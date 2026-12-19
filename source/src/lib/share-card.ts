import type { BusLine } from '@/lib/probability';
import { expectedUniformTime, formatNumber } from '@/lib/probability';
import { BUPT_EMBLEM_DATA_URL } from '@/lib/bupt-emblem';

let emblemPromise: Promise<HTMLImageElement> | null = null;

/** 懒加载内联的院徽图片（base64 data URL，不需要网络）。 */
function loadEmblem(): Promise<HTMLImageElement> {
  if (!emblemPromise) {
    emblemPromise = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('院徽加载失败'));
      img.src = BUPT_EMBLEM_DATA_URL;
    });
  }
  return emblemPromise;
}

export const SHARE_CARD_WIDTH = 1200;
export const SHARE_CARD_HEIGHT = 630;

const INK = '#24332f';
const MUTED = '#68756f';
const PAPER = '#fff9ef';
const PINK = '#ef7d88';
const SERIF = "'Noto Serif SC','Songti SC','SimSun',serif";
const SANS = "'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif";
const MONO = "ui-monospace,'SFMono-Regular',Menlo,Consolas,monospace";

const TILTS = [-3, 2.5, -2, 3, -2.5, 2];

function roundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** 四角小星星（twinkle）。 */
function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fillStyle = color;
  ctx.fill();
}

/** 头顶饰品（不套圆牌，直接戴在头上）：海棠花 / 杏 / 青柚 / 小太阳 / 葡萄 / 蜜桃。 */
function drawOrnament(ctx: CanvasRenderingContext2D, x: number, y: number, index: number, active: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const fill = active ? undefined : '#d4d1c5';
  const stroke = active ? INK : '#b8b6aa';

  if (index === 0) {
    // 海棠花：五片圆花瓣 + 金花心
    for (let k = 0; k < 5; k += 1) {
      const angle = -Math.PI / 2 + (k * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * 9, Math.sin(angle) * 9, 7, 0, Math.PI * 2);
      ctx.fillStyle = active ? '#ff9aa5' : fill ?? '#d4d1c5';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = active ? '#ffd66b' : '#e0ddd2';
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else if (index === 1) {
    // 杏子 + 绿叶 + 高光
    ctx.beginPath();
    ctx.arc(0, 2, 10, 0, Math.PI * 2);
    ctx.fillStyle = active ? '#f6b64e' : fill ?? '#d4d1c5';
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(7.5, -8, 7, 3.6, -0.7, 0, Math.PI * 2);
    ctx.fillStyle = active ? '#63a88f' : '#c4c2b6';
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-3.4, -0.6, 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fill();
  } else if (index === 2) {
    // 青柚：圆滚滚 + 叶子 + 高光
    ctx.beginPath();
    ctx.arc(0, 2, 10.5, 0, Math.PI * 2);
    ctx.fillStyle = active ? '#a6d99c' : fill ?? '#d4d1c5';
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(6.5, -9, 6.5, 3.2, -0.6, 0, Math.PI * 2);
    ctx.fillStyle = active ? '#63a88f' : '#c4c2b6';
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-3.6, -1, 2.1, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fill();
  } else if (index === 3) {
    // 小太阳
    ctx.strokeStyle = active ? '#e9a23b' : stroke;
    ctx.lineWidth = 2.6;
    for (let k = 0; k < 8; k += 1) {
      const angle = (k * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * 10, Math.sin(angle) * 10);
      ctx.lineTo(Math.cos(angle) * 14.5, Math.sin(angle) * 14.5);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = active ? '#ffd66b' : fill ?? '#d4d1c5';
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  } else if (index === 4) {
    // 葡萄：三颗圆葡萄 + 小梗 + 高光
    ctx.strokeStyle = active ? '#3f7350' : stroke;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(3, -13);
    ctx.stroke();
    const grapes: [number, number][] = [[-6, -4], [6, -4], [0, 5]];
    for (const [dx, dy] of grapes) {
      ctx.beginPath();
      ctx.arc(dx, dy, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = active ? '#9277b8' : fill ?? '#d4d1c5';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(-1.6, -5.8, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fill();
  } else {
    // 蜜桃：粉粉的桃子 + 叶子
    for (const dx of [-4.5, 4.5]) {
      ctx.beginPath();
      ctx.arc(dx, 2, 7.2, 0, Math.PI * 2);
      ctx.fillStyle = active ? '#ffb4a0' : fill ?? '#d4d1c5';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(6.2, -8.4, 5.6, 2.8, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = active ? '#63a88f' : '#c4c2b6';
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * 一只线路娃娃（原点在头部圆心）：
 * 彩色头套 + 白色小脸 + 大眼睛高光 + 腮红 + ω 小嘴；未集章的是灰色虚线轮廓、闭眼打瞌睡。
 */
function drawMascot(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  line: BusLine,
  index: number,
  owned: boolean,
  tilt: number,
  emblem: HTMLImageElement,
): void {
  const color = owned ? line.color : '#ebe6d8';
  const outline = owned ? INK : '#b9b6aa';
  const faceFill = owned ? '#fffaf0' : '#f4f1e6';
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 地面小阴影
  ctx.beginPath();
  ctx.ellipse(0, 88, 34, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(36,51,47,0.10)';
  ctx.fill();

  // 小脚
  ctx.fillStyle = owned ? INK : '#c7c5b9';
  for (const dx of [-17, 17]) {
    ctx.beginPath();
    ctx.ellipse(dx, 79, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 小手（伸在身子两侧）
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3;
  if (!owned) ctx.setLineDash([5, 4]);
  for (const dx of [-36, 36]) {
    ctx.beginPath();
    ctx.arc(dx, 50, 9, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // 身子
  ctx.beginPath();
  roundedRectPath(ctx, -31, 30, 62, 50, 22);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3.5;
  if (!owned) ctx.setLineDash([6, 5]);
  ctx.stroke();
  ctx.setLineDash([]);

  // 小肚皮
  ctx.beginPath();
  ctx.ellipse(0, 57, 18, 14, 0, 0, Math.PI * 2);
  ctx.fillStyle = faceFill;
  ctx.fill();

  // 已集章的娃娃：肚皮上印一枚北邮数学科学学院院徽（真实院徽图片，圆形裁切）
  if (owned) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 57, 12.5, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(emblem, -12.5, 44.5, 25, 25);
    ctx.restore();
  }

  // 头
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3.5;
  if (!owned) ctx.setLineDash([6, 5]);
  ctx.stroke();
  ctx.setLineDash([]);

  // 头顶高光
  if (owned) {
    ctx.beginPath();
    ctx.ellipse(-24, -22, 8, 4.2, -0.55, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fill();
  }

  // 白色小脸
  ctx.beginPath();
  ctx.ellipse(0, 8, 30, 26, 0, 0, Math.PI * 2);
  ctx.fillStyle = faceFill;
  ctx.fill();

  if (owned) {
    // 腮红
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#ffb9c2';
    for (const dx of [-22, 22]) {
      ctx.beginPath();
      ctx.ellipse(dx, 17, 5.5, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 大眼睛 + 两颗高光
    for (const dx of [-13, 13]) {
      ctx.beginPath();
      ctx.ellipse(dx, 3, 5.2, 6.8, 0, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(dx + 1.8, 0.4, 2.1, 0, Math.PI * 2);
      ctx.fillStyle = '#fffdf8';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(dx - 1.6, 5.2, 1.0, 0, Math.PI * 2);
      ctx.fillStyle = '#fffdf8';
      ctx.fill();
    }

    // ω 小嘴
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    for (const dx of [-3.6, 3.6]) {
      ctx.beginPath();
      ctx.arc(dx, 17, 3.6, 0.05 * Math.PI, 0.95 * Math.PI);
      ctx.stroke();
    }
  } else {
    // 打瞌睡：闭眼弧 + 小嘴
    ctx.strokeStyle = '#9aa097';
    ctx.lineWidth = 2.4;
    for (const dx of [-13, 13]) {
      ctx.beginPath();
      ctx.arc(dx, 5, 5, 0, Math.PI);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-3.5, 19);
    ctx.lineTo(3.5, 19);
    ctx.stroke();
  }

  // 头顶饰品
  drawOrnament(ctx, 0, -46, index, owned);

  if (owned) {
    sparkle(ctx, -42, -30, 7, '#ffd66b');
    sparkle(ctx, 38, -44, 4.5, '#ffd66b');
  } else {
    ctx.save();
    ctx.fillStyle = '#a3a89e';
    ctx.textAlign = 'center';
    ctx.font = `800 14px ${SANS}`;
    ctx.fillText('z', -36, -32);
    ctx.font = `800 19px ${SANS}`;
    ctx.fillText('z', -46, -46);
    ctx.restore();
  }
  ctx.restore();
}

/** 可选手账战绩，有才画、没有就自动跳过。 */
export type ShareCardExtras = {
  settled?: number;
  hits?: number;
  bestStreak?: number;
  dispatchDone?: number;
};

/**
 * 画「我的六线实验卡」分享图（1200×630）。
 * 版式：顶部六色带 + 标题，左侧金句，右侧期望与图鉴数字 + 手账战绩 + 六色 λ，
 * 撕线以下是一排六只线路娃娃（已集章的彩色微笑，未集章的灰色虚线打瞌睡）。
 */
export async function drawShareCard(
  ctx: CanvasRenderingContext2D,
  lines: BusLine[],
  collected: Set<number>,
  expectation: number,
  extras: ShareCardExtras = {},
): Promise<void> {
  const emblem = await loadEmblem();
  const W = SHARE_CARD_WIDTH;
  const H = SHARE_CARD_HEIGHT;

  // 纸面 + 点阵
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(36,51,47,0.055)';
  for (let y = 44; y < H; y += 28) {
    for (let x = 44; x < W; x += 28) {
      ctx.beginPath();
      ctx.arc(x, y, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 外框
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  roundedRectPath(ctx, 26, 26, W - 52, H - 52, 26);
  ctx.stroke();

  // 顶部六色带
  const ribbonX = 64;
  const ribbonY = 46;
  const ribbonW = W - 128;
  const ribbonH = 8;
  ctx.save();
  roundedRectPath(ctx, ribbonX, ribbonY, ribbonW, ribbonH, 4);
  ctx.clip();
  const seg = ribbonW / lines.length;
  lines.forEach((line, i) => {
    ctx.fillStyle = line.color;
    ctx.fillRect(ribbonX + i * seg, ribbonY, seg + 1, ribbonH);
  });
  ctx.restore();

  // 页眉
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // 小公交徽标（对应站点的站牌 logo）
  ctx.save();
  ctx.translate(86, 96);
  ctx.rotate((-4 * Math.PI) / 180);
  roundedRectPath(ctx, -18, -18, 36, 36, 11);
  ctx.fillStyle = PINK;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  roundedRectPath(ctx, -11, -10, 22, 15, 5);
  ctx.fillStyle = '#fffaf0';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fillRect(-8, -7, 6, 5);
  ctx.fillRect(2, -7, 6, 5);
  ctx.beginPath();
  ctx.arc(-6, 7.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(6, 7.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = `800 28px ${SERIF}`;
  ctx.fillText('下一站，概率', 116, 108);
  const titleW = ctx.measureText('下一站，概率').width;
  ctx.fillStyle = MUTED;
  ctx.font = `600 12px ${MONO}`;
  ctx.fillText('THE NEXT BUS · 概率站台实验卡', 116 + titleW + 16, 106);
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = `600 13px ${MONO}`;
  ctx.fillText('Vol. 01 · 六线集章', W - 68, 108);

  // 左侧金句
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = `900 54px ${SERIF}`;
  ctx.fillText('随机性有结构，', 68, 212);
  ctx.fillText('结构可被计算，', 68, 278);
  ctx.fillStyle = PINK;
  ctx.fillText('但结构有边界。', 68, 344);
  ctx.fillStyle = MUTED;
  ctx.font = `500 18px ${SANS}`;
  ctx.fillText('下一班无法预言，长久的规律却可以。', 68, 390);
  sparkle(ctx, 470, 190, 8, '#ffd66b');
  sparkle(ctx, 480, 322, 5, '#ffd66b');

  // 右侧数据
  const statX = 668;
  ctx.fillStyle = MUTED;
  ctx.font = `600 13px ${SANS}`;
  ctx.fillText('当前理论 E[T]', statX, 180);
  ctx.fillStyle = INK;
  ctx.font = `800 58px ${SERIF}`;
  const numText = formatNumber(expectation, 2);
  ctx.fillText(numText, statX, 244);
  const numberW = ctx.measureText(numText).width;
  ctx.fillStyle = MUTED;
  ctx.font = `500 20px ${SANS}`;
  ctx.fillText('天', statX + numberW + 8, 244);
  ctx.fillStyle = MUTED;
  ctx.font = `500 13px ${SANS}`;
  ctx.fillText(`若六线均匀：${formatNumber(expectedUniformTime(6), 2)} 天`, statX, 272);

  const stat2X = 908;
  ctx.fillStyle = MUTED;
  ctx.font = `600 13px ${SANS}`;
  ctx.fillText('本次图鉴', stat2X, 180);
  ctx.fillStyle = INK;
  ctx.font = `800 58px ${SERIF}`;
  ctx.fillText(`${collected.size} / ${lines.length}`, stat2X, 244);
  ctx.fillStyle = MUTED;
  ctx.font = `500 13px ${SANS}`;
  ctx.fillText(collected.size >= lines.length ? '六线集齐！' : `还差 ${lines.length - collected.size} 枚集齐`, stat2X, 272);

  // 手账战绩（有才画，没有自动跳过）
  const parts: string[] = [];
  if ((extras.settled ?? 0) > 0) parts.push(`押注命中 ${extras.hits ?? 0}/${extras.settled}`);
  if ((extras.bestStreak ?? 0) >= 2) parts.push(`最长连击 ×${extras.bestStreak}`);
  if ((extras.dispatchDone ?? 0) > 0) parts.push(`调度员关卡 ${extras.dispatchDone}/3`);
  if (parts.length > 0) {
    ctx.fillStyle = '#4c5f58';
    ctx.font = `600 13px ${SANS}`;
    ctx.fillText(parts.join(' · '), statX, 308);
  }

  // λ 六色小圆点
  let lx = statX;
  ctx.fillStyle = MUTED;
  ctx.font = `600 13px ${MONO}`;
  ctx.fillText('λ', lx, 342);
  lx += 20;
  ctx.font = `500 13px ${MONO}`;
  lines.forEach((line) => {
    ctx.beginPath();
    ctx.arc(lx + 4.5, 338, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = line.color;
    ctx.fill();
    lx += 14;
    const valueText = line.lambda.toFixed(2);
    ctx.fillStyle = MUTED;
    ctx.fillText(valueText, lx, 342);
    lx += ctx.measureText(valueText).width + 16;
  });

  // 撕线
  const PERF_Y = 414;
  ctx.save();
  ctx.strokeStyle = 'rgba(36,51,47,0.28)';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(64, PERF_Y);
  ctx.lineTo(W - 64, PERF_Y);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.arc(26, PERF_Y, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(W - 26, PERF_Y, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(26, PERF_Y, 17, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W - 26, PERF_Y, 17, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();

  // 撕线小字
  const perfText = '沿 虚 线 撕 下';
  ctx.font = `600 11px ${SANS}`;
  const perfW = ctx.measureText(perfText).width;
  ctx.fillStyle = PAPER;
  ctx.fillRect(W / 2 - perfW / 2 - 14, PERF_Y - 10, perfW + 28, 20);
  ctx.fillStyle = '#97a09a';
  ctx.textAlign = 'center';
  ctx.fillText(perfText, W / 2, PERF_Y + 4);
  ctx.textAlign = 'left';

  // 六只线路娃娃
  const HEAD_Y = 486;
  const LABEL_Y = 590;
  const firstX = 128;
  const step = (W - firstX * 2) / Math.max(1, lines.length - 1);
  ctx.textAlign = 'center';
  lines.forEach((line, i) => {
    const cx = firstX + i * step;
    const owned = collected.has(line.id);
    const tilt = (TILTS[i % TILTS.length] * Math.PI) / 180;
    drawMascot(ctx, cx, HEAD_Y, line, i, owned, tilt, emblem);
    ctx.fillStyle = owned ? INK : '#8b928c';
    ctx.font = `700 16px ${SANS}`;
    ctx.fillText(line.name, cx, LABEL_Y);
  });
  ctx.textAlign = 'left';
}
