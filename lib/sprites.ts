// Original 12x12 pixel sprites of generic food. Deliberately no logos, arches or mascots.
export const COLORS: Record<string, string> = {
  K: "#1C1C1C", d: "#6B6B6B", W: "#FCFCFC", R: "#D82800", Y: "#F8B800",
  T: "#FCA044", B: "#883800", G: "#00A800", C: "#3CBCFC", P: "#F878F8", M: "#AC7C00",
};

export const SPRITES: Record<string, string[]> = {
  burger: [
    "............", "...TTTTTT...", "..TTWTTWTT..", ".TTTTTTTTTT.", ".TTTTTTTTTT.", ".GGGGGGGGGG.",
    ".YYYYYYYYYY.", ".BBBBBBBBBB.", ".BBBBBBBBBB.", ".TTTTTTTTTT.", "..TTTTTTTT..", "............",
  ],
  bigburger: [
    "...TTTTTT...", "..TTWTTWTT..", ".TTTTTTTTTT.", ".GGGGGGGGGG.", ".BBBBBBBBBB.", ".TTTTTTTTTT.",
    ".GGGGGGGGGG.", ".YYYYYYYYYY.", ".BBBBBBBBBB.", ".TTTTTTTTTT.", "..TTTTTTTT..", "............",
  ],
  rib: [
    "............", "............", "..TTTTTTTTT.", ".TTWTTTWTTTT", ".BBKBBKBBKBB", ".BBBBBBBBBBB",
    ".GGGGGGGGGGG", ".TTTTTTTTTTT", "..TTTTTTTTT.", "............", "............", "............",
  ],
  fries: [
    "............", "..Y..Y.Y..Y.", "..Y.YY.YY.Y.", "..YYYY.YYYY.", "..YYYYYYYYY.", ".RRRRRRRRRR.",
    ".RRRRRRRRRR.", ".RRRRRRRRRR.", ".RRRRRRRRRR.", "..RRRRRRRR..", "..RRRRRRRR..", "............",
  ],
  nuggets: [
    "............", "............", "..TT..TT....", ".TTTT.TTTT..", ".TTTTTTTTTT.", "..RRRRRRRR..",
    "..RRRRRRRR..", "..RRWWWWRR..", "..RRRRRRRR..", "..RRRRRRRR..", "............", "............",
  ],
  drink: [
    "......K.....", ".....K......", ".KKKKKKKKKK.", "..WWWWWWWW..", "..RRRRRRRR..", "..WWWWWWWW..",
    "...WWWWWW...", "...RRRRRR...", "...WWWWWW...", "...WWWWWW...", "....WWWW....", "............",
  ],
  shake: [
    "......K.....", "....WWWK....", "...WWWWWW...", "..WWPWWWPW..", "..WWWWWWWW..", "..PPPPPPPP..",
    "...WWWWWW...", "...PPPPPP...", "...WWWWWW...", "...WWWWWW...", "....WWWW....", "............",
  ],
  cone: [
    ".....WW.....", "....WWWW....", "...WWWWWW...", "..WWWWWWWW..", "...WWWWWW...", "...TTTTTT...",
    "...TBTTBT...", "....TTTT....", "....TBTT....", ".....TT.....", ".....T......", "............",
  ],
  pie: [
    "............", "............", "............", ".TTTTTTTTTT.", ".TBTTBTTBTT.", ".TTTTTTTTTT.",
    ".TTBTTBTTBT.", ".TTTTTTTTTT.", "............", "............", "............", "............",
  ],
  hashbrown: [
    "............", "............", "...TTTTTT...", "..TTTYTTTT..", ".TTYTTTTYTT.", ".TTTTTYTTTT.",
    ".TTYTTTTTYT.", "..TTTTYTTT..", "...TTTTTT...", "............", "............", "............",
  ],
  muffin: [
    "............", "...TTTTTT...", "..TTTTTTTT..", ".TTTTTTTTTT.", ".WWWWWWWWWW.", ".WWWYYYYWWW.",
    ".RRRRRRRRRR.", ".TTTTTTTTTT.", "..TTTTTTTT..", "............", "............", "............",
  ],
  hotcakes: [
    "............", ".....YY.....", "...TTTTTT...", "..BTTTTTTB..", "..TTTTTTTT..", "..BTTTTTTB..",
    "..TTTTTTTT..", "..BTTTTTTB..", ".WWWWWWWWWW.", "............", "............", "............",
  ],
  box: [
    "...Y....Y...", "...Y....Y...", "....YYYY....", "..RRRRRRRR..", ".RRRRRRRRRR.", ".RRRRRRRRRR.",
    ".RRYYYYYYRR.", ".RRRRRRRRRR.", ".RRRRRRRRRR.", ".RRRRRRRRRR.", "............", "............",
  ],
  coin: [
    "............", "....KKKK....", "...KYYYYK...", "..KYWYYYYK..", "..KYWYYYYK..", "..KYYYYYYK..",
    "..KYYYYYYK..", "..KYYYYYMK..", "...KYYYMK...", "....KKKK....", "............", "............",
  ],
  star: [
    ".....YY.....", ".....YY.....", "....YYYY....", "YYYYYWYYYYYY", ".YYYWYYYYYY.", "..YYYYYYYY..",
    "...YYYYYY...", "...YYYYYY...", "..YYY..YYY..", "..YY....YY..", ".YY......YY.", "............",
  ],
  register: [
    "............", ".KKKKKK.....", ".KCCCCK.....", ".KKKKKK.....", "..KK........", ".RRRRRRRRRR.",
    ".RWRWRWRWRR.", ".RRRRRRRRRR.", ".RWRWRWRWRR.", ".KKKKKKKKKK.", ".KYYYYYYYYK.", ".KKKKKKKKKK.",
  ],
  water: [
    "......K.....", ".....K......", ".KKKKKKKKKK.", "..WWWWWWWW..", "..WCCCCCCW..", "...WCCCCW...",
    "...WCCCCW...", "...WCCCCW...", "...WWWWWW...", "....WWWW....", "............", "............",
  ],
  chicken: [
    "............", "...TTTTTT...", "..TTWTTWTT..", ".TTTTTTTTTT.", ".GGGGGGGGGG.", "MTMMTMMTMMTM",
    "MMTMMTMMTMMM", ".WWWWWWWWWW.", ".TTTTTTTTTT.", "..TTTTTTTT..", "............", "............",
  ],
  hotdog: [
    "............", "............", "............", ".RRRRRRRRRR.", "RYRRYRRYRRYR", ".TTTTTTTTTT.",
    "TTTTTTTTTTTT", ".TTTTTTTTTT.", "............", "............", "............", "............",
  ],
  rings: [
    "............", "............", "..TTTT......", ".TT..TT.....", ".T....TTTT..", ".TT..TTT.TT.",
    "..TTTTT...T.", "......TT.TT.", ".......TTT..", "............", "............", "............",
  ],
  salad: [
    "............", "............", "...G.GG.G...", "..GGRGGGRG..", ".GGGGGRGGGG.", ".WWWWWWWWWW.",
    ".WCCCCCCCCW.", "..WWWWWWWW..", "...WWWWWW...", "............", "............", "............",
  ],
  coffee: [
    "....W..W....", "...W..W.....", "....W..W....", "............", "..WWWWWWW...", "..WBBBBBWWW.",
    "..WWWWWWW.W.", "..WRRRRRWWW.", "..WWWWWWW...", "...WWWWW....", "............", "............",
  ],
  cookie: [
    "............", "............", "....TTTT....", "..TTBTTTTT..", ".TTTTTTBTTT.", ".TBTTTTTTTT.",
    ".TTTTBTTTBT.", ".TTTTTTTTTT.", "..TTBTTTTT..", "....TTTT....", "............", "............",
  ],
  sundae: [
    ".....R......", ".....K......", "...BBBBBB...", "..BWWBWWBB..", "..WWWWWWWW..", ".YYYYYYYYYY.",
    "..WWWWWWWW..", "...WWWWWW...", "....WWWW....", ".....WW.....", "....WWWW....", "............",
  ],
  tenders: [
    "............", "..T.TT..T...", ".TTTTT.TTT..", ".TTTTTTTTTT.", "..TTTTTTTTT.", ".RRRRRRRRRR.",
    ".RRWWWWWWRR.", ".RRRRRRRRRR.", ".RRRRRRRRRR.", "..RRRRRRRR..", "............", "............",
  ],
  wrap: [
    "............", "........GG..", ".......GWWW.", "......TWWWT.", ".....TTWWTT.", "....TTTTTT..",
    "...TTTTTT...", "..TTTTTT....", ".TTTTTT.....", ".TTTTT......", "..TTT.......", "............",
  ],
  hat: [
    "............", "....KKKK....", "...KYYYYK...", "...KYYYYK...", "...KRRRRK...", ".KKKKKKKKKK.",
    ".KWWWWWWWWK.", "..KKKKKKKK..", "............", "............", "............", "............",
  ],
  shirt: [
    "............", ".KK......KK.", "KRRK.KK.KRRK", "KRRRKRRKRRRK", ".KRRRRRRRRK.", "..KRRRRRRK..",
    "..KRRRRRRK..", "..KRYYYYRK..", "..KRRRRRRK..", "..KRRRRRRK..", "...KKKKKK...", "............",
  ],
  miss: [
    "............", "............", "............", "....KKKK....", "...KddddK...", "...KddddK...",
    "...KddddK...", "...KddddK...", "....KKKK....", "............", "............", "............",
  ],
};

