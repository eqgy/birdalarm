/**
 * The three birds sizes are compared against, traced from the app's own photos. `span` is the
 * distance from bill tip to tail tip in the drawing's units, so birds can be drawn to scale.
 * `mirror` turns a bird round so all three face the same way.
 */
import Svg, { G, Path } from 'react-native-svg';

export interface BirdShape {
  box: readonly [number, number, number, number];
  span: number;
  mirror: boolean;
  legWidth: number;
  legs: string;
  body: string;
}

export const SPARROW: BirdShape = {
  box: [53, 162, 733, 439],
    span: 796,
    mirror: false,
    legWidth: 12,
    legs: 'M 389.0 511.8 L 410.9 541.5 L 433.2 569.2 M 433.2 569.2 L 411.5 574.4 M 433.2 569.2 L 465.9 578.8 M 437.1 516.7 L 469.7 544.8 L 503.7 575.2 M 503.7 575.2 L 476.3 587.3 M 503.7 575.2 L 547.4 577.1 L 588.9 579.5',
    body: 'M775.5 233.6 C776 234 765 216 758.6 209.2 C752 202 744 198 735.9 191.6 C727 186 718 178 707.2 173.7 C696 170 684 168 671.5 168.5 C659 169 646 173 635.0 179.6 C624 186 613 196 603.3 206.1 C594 216 588 231 578.7 241.5 C569 252 558 259 545.7 268.8 C533 278 519 288 504.0 298.2 C489 309 473 321 454.9 333.0 C437 345 416 355 397.6 368.0 C379 381 359 399 342.6 410.7 C326 422 317 429 299.4 437.7 C282 447 238 464 237.8 464.5 C238 464 263 468 261.7 472.1 C260 476 241 480 227.3 487.8 C213 495 197 505 178.5 516.6 C160 528 133 545 113.8 557.0 C95 569 63 588 63.4 588.5 C63 588 81 601 81.1 600.8 C81 601 87 604 97.6 600.5 C108 597 126 590 143.3 580.3 C161 571 183 552 201.3 542.3 C219 533 234 528 250.7 524.0 C267 520 283 517 299.8 515.8 C317 514 338 514 351.5 514.4 C366 515 372 516 383.8 516.7 C395 518 407 521 419.7 520.9 C432 521 446 520 459.7 516.8 C473 514 486 509 502.1 502.0 C519 495 540 487 558.2 476.9 C576 467 595 456 610.0 443.7 C625 432 640 419 650.5 405.9 C662 393 669 381 676.0 366.6 C683 352 690 332 692.7 321.2 C696 311 690 313 694.8 303.2 C700 294 714 274 722.2 264.4 C730 255 735 252 743.7 246.8 C753 242 776 234 775.5 233.6Z',
};

export const ROBIN: BirdShape = {
  box: [141, 145, 585, 487],
    span: 667,
    mirror: false,
    legWidth: 13,
    legs: 'M425 530 L446 572 L466 604 M466 604 L440 622 M466 604 L478 626 M466 604 L492 606 M494 528 L518 556 L540 578 M540 578 L522 596 M540 578 L556 596 M540 578 L566 578',
    body: 'M716.0 174.0 C716 174 699 168 690.0 167.0 C681 166 670 168 660.0 169.0 C650 170 640 176 632.0 174.0 C624 172 620 163 612.0 159.0 C604 155 595 152 585.0 151.0 C575 150 563 152 553.0 155.0 C543 158 532 164 524.0 171.0 C516 178 508 186 502.0 196.0 C496 206 493 218 489.0 228.0 C485 238 482 248 478.0 256.0 C474 264 471 271 464.0 278.0 C457 285 445 289 434.0 297.0 C423 305 410 312 398.0 325.0 C386 338 373 361 362.0 378.0 C351 395 340 414 330.0 428.0 C320 442 313 454 300.0 463.0 C287 472 268 476 250.0 484.0 C232 492 206 500 190.0 508.0 C174 516 151 529 151.0 529.0 C151 529 168 534 178.0 536.0 C188 538 214 543 214.0 543.0 C214 543 237 536 246.0 533.0 C255 530 258 526 268.0 522.0 C278 518 294 514 305.0 511.0 C316 508 324 502 335.0 503.0 C346 504 361 509 372.0 514.0 C383 519 392 526 402.0 531.0 C412 536 419 540 430.0 542.0 C441 544 454 542 466.0 541.0 C478 540 492 539 505.0 536.0 C518 533 532 529 545.0 523.0 C558 517 571 509 582.0 498.0 C593 487 604 472 613.0 456.0 C622 440 628 423 633.0 405.0 C638 387 640 366 640.0 350.0 C640 334 638 321 634.0 308.0 C630 295 623 282 618.0 274.0 C613 266 605 268 604.0 262.0 C603 256 608 248 612.0 240.0 C616 232 620 219 626.0 212.0 C632 205 638 201 645.0 197.0 C652 193 656 194 668.0 190.0 C680 186 716 174 716.0 174.0Z',
};

export const CROW: BirdShape = {
  box: [90, 120, 782, 750],
    span: 949,
    mirror: true,
    legWidth: 17,
    legs: 'M388 675 L366 748 L330 826 M330 826 L268 844 M330 826 L384 834 M330 826 L300 846 M520 690 L512 752 L490 830 M490 830 L424 853 M490 830 L508 862 M490 830 L456 858',
    body: 'M100.0 175.0 C100 175 116 162 128.0 157.0 C140 152 158 148 172.0 145.0 C186 142 202 142 214.0 139.0 C226 136 235 130 247.0 128.0 C259 126 274 125 286.0 126.0 C298 127 311 131 322.0 136.0 C333 141 343 148 352.0 157.0 C361 166 369 175 377.0 187.0 C385 199 396 216 402.0 228.0 C408 240 410 250 413.0 262.0 C416 274 417 287 420.0 297.0 C423 307 428 312 433.0 320.0 C438 328 444 334 452.0 342.0 C460 350 472 357 484.0 366.0 C496 375 510 385 525.0 398.0 C540 411 556 426 572.0 443.0 C588 460 607 482 622.0 500.0 C637 518 652 538 664.0 553.0 C676 568 682 580 693.0 592.0 C704 604 717 615 732.0 626.0 C747 637 767 647 782.0 660.0 C797 673 811 688 824.0 702.0 C837 716 862 741 862.0 741.0 C862 741 848 749 848.0 749.0 C848 749 814 746 800.0 748.0 C786 750 764 759 764.0 759.0 C764 759 736 755 724.0 752.0 C712 749 702 747 690.0 741.0 C678 735 663 726 652.0 718.0 C641 710 634 698 624.0 690.0 C614 682 604 671 594.0 669.0 C584 667 575 673 566.0 678.0 C557 683 550 695 542.0 699.0 C534 703 525 706 518.0 704.0 C511 702 508 694 500.0 690.0 C492 686 480 684 470.0 680.0 C460 676 450 668 440.0 668.0 C430 668 418 674 408.0 678.0 C398 682 389 694 380.0 695.0 C371 696 362 693 352.0 686.0 C342 679 329 665 318.0 652.0 C307 639 297 622 286.0 606.0 C275 590 260 573 250.0 556.0 C240 539 230 522 224.0 505.0 C218 488 214 470 212.0 452.0 C210 434 212 417 214.0 400.0 C216 383 221 367 224.0 350.0 C227 333 231 315 232.0 300.0 C233 285 231 273 229.0 262.0 C227 251 226 242 222.0 232.0 C218 222 215 207 208.0 200.0 C201 193 192 193 180.0 191.0 C168 189 151 189 138.0 186.0 C125 183 100 175 100.0 175.0Z',
};

/** A bird drawn so that its bill tip to tail tip is `length` points long. */
export function figureSize(shape: BirdShape, length: number) {
  const k = length / shape.span;
  return { width: shape.box[2] * k, height: shape.box[3] * k };
}

/**
 * How the figure is drawn: solid ink; a pencil outline; a paper cut-out with a shadow under it
 * (`fill` is the paper, `color` the shadow and legs); or a pale rubber-stamp print.
 */
export type FigureLook = 'ink' | 'outline' | 'cutout' | 'stamp';

export function BirdFigure({ shape, length, color, look = 'ink', fill }: {
  shape: BirdShape; length: number; color: string; look?: FigureLook; fill?: string;
}) {
  const [x, y, w, h] = shape.box;
  // Drawing units per point on screen, so lines keep the same weight at any size.
  const pt = shape.span / length;
  const flip = shape.mirror ? `translate(${2 * x + w} 0) scale(-1 1)` : undefined;
  const legs = <Path d={shape.legs} fill="none" stroke={color} strokeWidth={look === 'outline' ? Math.min(shape.legWidth, 1.6 * pt) : shape.legWidth} strokeLinecap="round" strokeLinejoin="round" />;
  return (
    <Svg {...figureSize(shape, length)} viewBox={look === 'ink' ? `${x} ${y} ${w} ${h}` : `${x - 3 * pt} ${y - 3 * pt} ${w + 6 * pt} ${h + 6 * pt}`} opacity={look === 'stamp' ? 0.62 : 1}>
      <G transform={flip}>
        {look === 'cutout' && <Path d={shape.body} fill={color} opacity={0.35} transform={`translate(${1.5 * pt} ${2 * pt})`} />}
        {legs}
        {look === 'outline' ? (
          <Path d={shape.body} fill="none" stroke={color} strokeWidth={1.6 * pt} strokeLinejoin="round" />
        ) : look === 'stamp' ? (
          <>
            <Path d={shape.body} fill={color} opacity={0.55} />
            <Path d={shape.body} fill="none" stroke={color} strokeWidth={1.4 * pt} strokeDasharray={`${3 * pt} ${1.5 * pt}`} />
          </>
        ) : (
          <Path d={shape.body} fill={look === 'cutout' ? (fill ?? color) : color} />
        )}
      </G>
    </Svg>
  );
}
