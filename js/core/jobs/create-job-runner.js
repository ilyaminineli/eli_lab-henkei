function abortError(reason = "Job cancelled.") {
  if (reason instanceof Error) return reason;
  if (typeof DOMException === "function")
    return new DOMException(String(reason), "AbortError");
  const error = new Error(String(reason));
  error.name = "AbortError";
  return error;
}
export function createJobRunner({ concurrency = 2 } = {}) {
  if (!Number.isInteger(concurrency) || concurrency < 1)
    throw new RangeError("Concurrency must be a positive integer.");
  const jobs = new Map(),
    queue = [];
  let active = 0,
    sequence = 0,
    disposed = false;
  const snapshot = () =>
    Object.freeze(
      [...jobs.values()].map(({ id, state, progress, priority, error }) =>
        Object.freeze({
          id,
          state,
          progress,
          priority,
          error: error?.message ?? null,
        }),
      ),
    );
  const pump = () => {
    while (!disposed && active < concurrency && queue.length) {
      const job = queue.shift();
      if (job.state !== "queued") continue;
      active += 1;
      job.state = "running";
      Promise.resolve()
        .then(() =>
          job.task({
            signal: job.controller.signal,
            jobId: job.id,
            reportProgress(value) {
              if (job.state !== "running") return;
              const progress = Number(value);
              if (!Number.isFinite(progress))
                throw new TypeError("Progress must be finite.");
              job.progress = Math.min(1, Math.max(0, progress));
            },
          }),
        )
        .then(
          (result) => {
            if (job.state === "running") {
              job.state = "completed";
              job.progress = 1;
              job.resolve(result);
            }
          },
          (error) => {
            if (job.state === "running") {
              job.state = "failed";
              job.error = error;
              job.reject(error);
            }
          },
        )
        .finally(() => {
          active -= 1;
          pump();
        });
    }
  };
  const cancel = (id, reason = "Job cancelled.") => {
    const job = jobs.get(id);
    if (!job || ["completed", "failed", "cancelled"].includes(job.state))
      return false;
    job.state = "cancelled";
    job.error = abortError(reason);
    job.controller.abort(job.error);
    if (job.externalSignal && job.externalAbort)
      job.externalSignal.removeEventListener("abort", job.externalAbort);
    job.reject(job.error);
    pump();
    return true;
  };
  return Object.freeze({
    submit(task, { id, priority = 0, signal } = {}) {
      if (disposed) throw new Error("Job runner has been disposed.");
      if (typeof task !== "function")
        throw new TypeError("Job task must be a function.");
      const jobId = String(id ?? "job-" + ++sequence);
      if (jobs.has(jobId))
        throw new RangeError("Job ID already exists: " + jobId);
      if (signal?.aborted)
        return Object.assign(Promise.reject(abortError(signal.reason)), {
          jobId,
        });
      let resolve, reject;
      const promise = new Promise((res, rej) => {
        resolve = res;
        reject = rej;
      });
      const job = {
        id: jobId,
        task,
        priority: Number(priority) || 0,
        state: "queued",
        progress: 0,
        controller: new AbortController(),
        resolve,
        reject,
        externalSignal: signal,
        externalAbort: null,
      };
      if (signal) {
        job.externalAbort = () => cancel(jobId, signal.reason);
        signal.addEventListener("abort", job.externalAbort, { once: true });
      }
      jobs.set(jobId, job);
      queue.push(job);
      queue.sort((a, b) => b.priority - a.priority);
      promise.jobId = jobId;
      pump();
      return promise;
    },
    cancel,
    get(id) {
      const job = jobs.get(id);
      return job
        ? Object.freeze({
            id: job.id,
            state: job.state,
            progress: job.progress,
            priority: job.priority,
            error: job.error?.message ?? null,
          })
        : null;
    },
    list: snapshot,
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const job of jobs.values())
        if (["queued", "running"].includes(job.state))
          cancel(job.id, "Job runner disposed.");
    },
  });
}
