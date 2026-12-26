export const tornPaper = Object.freeze({
  id: "torn-paper",
  name: "Torn Paper",
  category: "materials",
  description: "A paper plate with a deliberately irregular lower edge.",
  defaults: { width: 1200, height: 360 },
  parameters: {
    width: { type: "number", min: 320, max: 4320 },
    height: { type: "number", min: 120, max: 1800 }
  },
  palette: { paper: "#e6e3d8" },
  elements: [
    { type: "path", d: "M 0 8 L 18 2 L 42 6 L 67 1 L 91 8 L 118 3 L 143 9 L 170 4 L 198 7 L 226 1 L 255 8 L 282 4 L 310 9 L 340 3 L 370 8 L 402 2 L 432 7 L 462 4 L 492 10 L 522 3 L 552 8 L 582 2 L 612 7 L 642 3 L 672 9 L 702 2 L 732 8 L 762 4 L 792 9 L 822 2 L 852 7 L 882 3 L 912 9 L 942 2 L 972 8 L 1002 4 L 1032 9 L 1062 3 L 1092 8 L 1122 2 L 1152 7 L 1180 3 L 1200 8 V 350 L 1174 355 L 1148 351 L 1122 358 L 1096 352 L 1070 359 L 1044 353 L 1018 358 L 992 352 L 966 359 L 940 354 L 914 360 L 888 353 L 862 358 L 836 352 L 810 359 L 784 353 L 758 360 L 732 354 L 706 358 L 680 352 L 654 359 L 628 353 L 602 360 L 576 354 L 550 358 L 524 352 L 498 359 L 472 353 L 446 360 L 420 354 L 394 358 L 368 352 L 342 359 L 316 353 L 290 360 L 264 354 L 238 358 L 212 352 L 186 359 L 160 353 L 134 360 L 108 354 L 82 358 L 56 352 L 30 359 L 0 350 Z", fill: "$paper" }
  ]
});
