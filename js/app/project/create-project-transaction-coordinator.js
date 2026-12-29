import { clone } from "../../shared/clone.js";

function fingerprint(value) {
  return JSON.stringify(value);
}

function validateCandidate(validate, candidate) {
  try {
    validate(candidate);
    return { valid: true, errors: [] };
  } catch (error) {
    return {
      valid: false,
      errors: [
        {
          code: "project-validation-failed",
          message: error instanceof Error ? error.message : String(error),
        },
      ],
    };
  }
}

/**
 * Creates session-scoped, optimistic project transactions for future adapters.
 * A transaction stages a complete next-project snapshot and commits it through
 * the session exactly once; the session remains the sole owner of history.
 */
export function createProjectTransactionCoordinator(
  session,
  { validate, cloneValue = clone } = {},
) {
  if (
    !session ||
    typeof session.getProject !== "function" ||
    typeof session.getRevision !== "function" ||
    typeof session.commitProject !== "function"
  ) {
    throw new TypeError(
      "A project session with getProject/getRevision/commitProject is required.",
    );
  }
  if (typeof validate !== "function")
    throw new TypeError("A project validator is required.");

  const transactions = new Map();
  const records = new Map();

  function beginTransaction(options = {}) {
    const id = options.id;
    if (typeof id !== "string" || !id.trim())
      throw new TypeError("Transaction id must be a non-empty string.");

    const hasExpectedRevision = Object.hasOwn(options, "expectedRevision");
    const expectedRevision = hasExpectedRevision
      ? options.expectedRevision
      : session.getRevision();
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0)
      throw new TypeError(
        "Transaction expectedRevision must be a non-negative safe integer.",
      );

    const existing = transactions.get(id);
    if (existing) {
      if (hasExpectedRevision && existing.baseRevision !== expectedRevision)
        throw new Error(
          "TRANSACTION_ID_REUSED: transaction id is already bound to another base revision.",
        );
      return existing.api;
    }

    const record = records.get(id);
    if (record) {
      if (hasExpectedRevision && record.baseRevision !== expectedRevision)
        throw new Error(
          "TRANSACTION_ID_REUSED: transaction id is already bound to another base revision.",
        );
      return createReplayHandle(id, record);
    }

    const currentRevision = session.getRevision();
    if (expectedRevision !== currentRevision)
      throw new Error(
        "TRANSACTION_BASE_STALE: expected revision does not match the current project session.",
      );
    const baseRevision = expectedRevision;
    const baseProject = cloneValue(session.getProject());
    let candidate = null;
    let hasCandidate = false;
    let candidateFingerprint = null;
    let state = "open";
    let lastValidation = { valid: false, errors: [] };
    let commitResult = null;

    function preview(nextProject) {
      if (state === "committed") {
        const nextFingerprint = fingerprint(nextProject);
        if (nextFingerprint !== candidateFingerprint)
          throw new Error(
            "TRANSACTION_ID_REUSED: committed transaction payload differs from the original.",
          );
        return {
          status: "already-committed",
          valid: true,
          errors: [],
          baseRevision,
          committedRevision: commitResult.revision,
        };
      }
      if (state !== "open") return { status: state, valid: false, errors: [] };
      candidate = cloneValue(nextProject);
      hasCandidate = true;
      lastValidation = validateCandidate(validate, candidate);
      candidateFingerprint = lastValidation.valid
        ? fingerprint(candidate)
        : null;
      return {
        status: "previewed",
        ...cloneValue(lastValidation),
        baseRevision,
        currentRevision: session.getRevision(),
      };
    }

    function commit() {
      if (state === "committed")
        return { ...cloneValue(commitResult), replayed: true };
      if (state !== "open") return { status: state, transactionId: id };
      if (!hasCandidate)
        return {
          status: "not-prepared",
          transactionId: id,
          errors: [
            {
              code: "missing-preview",
              message: "Preview a candidate project before committing.",
            },
          ],
        };
      const currentRevision = session.getRevision();
      if (currentRevision !== baseRevision) {
        state = "conflict";
        records.set(id, { baseRevision, state });
        return {
          status: "conflict",
          transactionId: id,
          expectedRevision: baseRevision,
          actualRevision: currentRevision,
        };
      }
      lastValidation = validateCandidate(validate, candidate);
      if (!lastValidation.valid)
        return {
          status: "invalid",
          transactionId: id,
          ...cloneValue(lastValidation),
        };

      try {
        const committedProject = session.commitProject(candidate);
        state = "committed";
        commitResult = {
          status: "committed",
          transactionId: id,
          revision: session.getRevision(),
          project: cloneValue(committedProject),
        };
      } catch (error) {
        // The session mutates before notifying observers. If notification throws,
        // detect the already-applied commit and make a retry idempotent.
        if (session.getRevision() === baseRevision + 1) {
          state = "committed";
          commitResult = {
            status: "committed",
            transactionId: id,
            revision: session.getRevision(),
            project: cloneValue(session.getProject()),
            notificationError:
              error instanceof Error ? error.message : String(error),
          };
        } else {
          throw error;
        }
      }
      records.set(id, {
        baseRevision,
        state,
        fingerprint: candidateFingerprint,
        revision: commitResult.revision,
      });
      return cloneValue(commitResult);
    }

    function cancel() {
      if (state !== "open") return false;
      candidate = null;
      hasCandidate = false;
      candidateFingerprint = null;
      state = "cancelled";
      records.set(id, { baseRevision, state });
      return true;
    }

    const api = Object.freeze({
      id,
      baseRevision,
      getBaseProject: () => cloneValue(baseProject),
      getStatus: () => state,
      preview,
      validate: () => cloneValue(lastValidation),
      commit,
      cancel,
    });
    transactions.set(id, { baseRevision, api });
    return api;
  }

  function createReplayHandle(id, record) {
    let replayFingerprint = null;
    const api = Object.freeze({
      id,
      baseRevision: record.baseRevision,
      getBaseProject: () => null,
      getStatus: () => record.state,
      preview(nextProject) {
        replayFingerprint = fingerprint(nextProject);
        if (
          record.state === "committed" &&
          replayFingerprint !== record.fingerprint
        )
          throw new Error(
            "TRANSACTION_ID_REUSED: committed transaction payload differs from the original.",
          );
        return {
          status:
            record.state === "committed" ? "already-committed" : record.state,
          valid: record.state === "committed",
          errors: [],
          baseRevision: record.baseRevision,
          committedRevision: record.revision ?? null,
        };
      },
      validate: () => ({ valid: record.state === "committed", errors: [] }),
      commit() {
        if (
          record.state === "committed" &&
          replayFingerprint === record.fingerprint
        )
          return {
            status: "committed",
            transactionId: id,
            revision: record.revision,
            replayed: true,
          };
        return { status: record.state, transactionId: id };
      },
      cancel: () => false,
    });
    transactions.set(id, { baseRevision: record.baseRevision, api });
    return api;
  }

  return Object.freeze({ beginTransaction });
}
