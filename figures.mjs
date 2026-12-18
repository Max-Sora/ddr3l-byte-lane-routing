import {
	readFileSync as read,
	writeFileSync as write,
	mkdirSync,
	readdirSync,
} from "node:fs";
import { resolve, join } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
process.chdir(import.meta.dirname);
const out = "docs/images",
	file = (_, n) => n,
	data = (_, n) => read(n, "utf8").replace(/^\uFEFF/, "");
const csv = (i, n) => {
	const [h, ...rows] = data(i, n).trim().split(/\r?\n/);
	const keys = h.split(",");
	return rows.map((r) =>
		Object.fromEntries(r.split(",").map((v, j) => [keys[j], v])),
	);
};
const col = (a, k) => a.map((x) => +x[k]),
	sum = (a, k) => col(a, k).reduce((s, x) => s + x, 0),
	min = (a, k) => Math.min(...col(a, k)),
	max = (a, k) => Math.max(...col(a, k));
const fmt = (x, d = 2) => Number(x).toFixed(d),
	f = (x) => +fmt(x),
	esc = (x) =>
		String(x)
			.replaceAll("&", "&amp;")
			.replaceAll("<", "&lt;")
			.replaceAll(">", "&gt;");
const navy = "#102a45",
	ink = "#183650",
	muted = "#475f76",
	teal = "#007866",
	blue = "#225bca",
	orange = "#bc430d",
	grid = "#d7e2ec",
	bg = "#f6f9fc",
	pale = "#e1f4ef",
	sand = "#fff0df",
	white = "#fff";
const rect = (x, y, w, h, c, r = 0) =>
	'<rect x="' +
	f(x) +
	'" y="' +
	f(y) +
	'" width="' +
	f(w) +
	'" height="' +
	f(h) +
	'" rx="' +
	r +
	'" fill="' +
	c +
	'"/>';
const txt = (x, y, s, size = 20, c = ink, w = 500, a = "start") =>
	'<text x="' +
	f(x) +
	'" y="' +
	f(y) +
	'" text-anchor="' +
	a +
	'" fill="' +
	c +
	'" font-size="' +
	size +
	'" font-weight="' +
	w +
	'">' +
	esc(s) +
	"</text>";
const mid = (x, y, s, size = 20, c = ink, w = 600) =>
	txt(x, y, s, size, c, w, "middle");
const line = (x, y, u, v, c = grid, w = 1, d = "") =>
	'<path stroke="' +
	c +
	'" stroke-width="' +
	f(w) +
	'" ' +
	(d ? 'stroke-dasharray="' + d + '"' : "") +
	' d="M' +
	f(x) +
	" " +
	f(y) +
	" L" +
	f(u) +
	" " +
	f(v) +
	'" />';
const dot = (x, y, r, c, stroke = white, w = 2) =>
	'<circle cx="' +
	f(x) +
	'" cy="' +
	f(y) +
	'" r="' +
	r +
	'" fill="' +
	c +
	'" stroke="' +
	stroke +
	'" stroke-width="' +
	w +
	'"/>';
const path = (pts, c, w = 4, d = "") =>
	'<polyline points="' +
	pts.map((p) => p.map(f).join(",")).join(" ") +
	'" fill="none" stroke="' +
	c +
	'" stroke-width="' +
	w +
	'" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="' +
	d +
	'"/>';
const svg = (s, w = 800, h = 480) =>
	'<svg xmlns="http://www.w3.org/2000/svg" width="' +
	w +
	'" height="' +
	h +
	'" viewBox="0 0 ' +
	w +
	" " +
	h +
	'" font-family="Arial, sans-serif">' +
	s +
	"</svg>";
const save = (n, s, h = 480) => write(join(out, n + ".svg"), svg(s, 800, h));
const frame = (title, scope, h = 480) =>
	rect(0, 0, 800, h, bg) +
	txt(30, 42, title, 28, navy, 700) +
	txt(30, 74, scope, 19, muted);
const legend = (x, y, c, s, d = "") =>
	line(x, y - 6, x + 34, y - 6, c, 5, d) + txt(x + 45, y, s, 20, c, 700);
const scale = (a, b, c, d) => (x) => c + ((x - a) * (d - c)) / (b - a);
function gridXY(X, Y, xs, ys, x1 = 92, x2 = 758, yt = 134, yb = 396) {
	return (
		xs
			.map(
				(x) => line(X(x), yt, X(x), yb) + mid(X(x), yb + 28, x, 19, muted, 500),
			)
			.join("") +
		ys
			.map(
				(y) =>
					line(x1, Y(y), x2, Y(y)) +
					txt(x1 - 12, Y(y) + 7, y, 19, muted, 500, "end"),
			)
			.join("")
	);
}
{
	let a = frame(
		"Tuning the DDR3L low byte",
		"KiCad track coordinates   /   Same scale   ·   DQ0 on top   ·   DQ1 via bottom",
	);
	let b = frame(
		"Flight time by signal",
		"Estimate   /   11 low-byte nets   ·   Two vias add 3.022 mm where used",
		570,
	);
	const X = scale(240, 285, 140, 751);
	b += legend(145, 112, orange, "Before") + legend(385, 112, teal, "Tuned");
	for (let i = 240; i <= 285; i += 5)
		b += line(X(i), 133, X(i), 500) + mid(X(i), 526, i, 18, muted);
	for (const [k, id] of ["baseline", "lane"].entries()) {
		const d = JSON.parse(data(2, "raw/" + id + ".json")),
			rows = csv(2, "reports/" + id + ".csv"),
			skew = fmt(max(rows, "flight_ps") - min(rows, "flight_ps"));
		assert.equal(skew, k ? "3.76" : "34.45");
		const off = 30 + k * 378,
			X2 = (x) => off + 48 + (x - 15) * 8.8,
			Y = (y) => 140 + (y - 18) * 8.8;
		a +=
			rect(off, 99, 361, 331, navy, 12) +
			txt(off + 18, 130, k ? "Tuned" : "Before", 21, white, 700) +
			txt(off + 342, 130, skew + " ps", 22, "#90f1db", 700, "end");
		for (const [n, x, y] of Object.values(d.pads).filter(
			([n, x, y]) => x >= 12 && x <= 47 && y >= 18 && y <= 49.5,
		))
			a += dot(X2(x), Y(y), 2.25, "#49627b", "none", 0);
		for (const [n, l, x, y, u, v, w] of d.tracks
			.filter((t) => /^D/.test(t[0]))
			.sort(
				(a, b) => Number(/^DQ[01]$/.test(a[0])) - Number(/^DQ[01]$/.test(b[0])),
			)) {
			const c = n === "DQ0" ? "#ffb35c" : n === "DQ1" ? "#63edd8" : "#91a9c1";
			a += path(
				[
					[X2(x), Y(y)],
					[X2(u), Y(v)],
				],
				c,
				n === "DQ0" || n === "DQ1" ? 3.5 : 1.5,
			);
		}
		for (const [n, x, y] of d.vias.filter((t) => /^D/.test(t[0])))
			a += dot(
				X2(x),
				Y(y),
				2.6,
				navy,
				n === "DQ1" ? "#63edd8" : "#91a9c1",
				1.5,
			);
		a +=
			line(off + 30, 395, off + 118, 395, white, 3) +
			txt(off + 30, 382, "10 mm", 18, white);
		for (const [i, r] of rows.entries()) {
			const y = 149 + 34 * i;
			if (!k)
				b += txt(32, y + 7, r.net, 18, ink, 600) + line(130, y, 751, y, grid);
			b += dot(X(+r.flight_ps), y, 7, k ? teal : orange);
		}
	}
	a +=
		legend(45, 465, "#b9660a", "DQ0") +
		legend(205, 465, teal, "DQ1") +
		legend(375, 465, "#7289a1", "Other data, mask and strobes");
	b += mid(450, 557, "Estimated board delay (ps)");
	assert.equal(sum(csv(2, "reports/opens.csv"), "unconnected_items"), 99);
	save("lane", a);
	const panel = (x, y, w, h, xx, yy, ww, hh) =>
		'<svg x="' +
		x +
		'" y="' +
		y +
		'" width="' +
		w +
		'" height="' +
		h +
		'" viewBox="' +
		[xx, yy, ww, hh].join(" ") +
		'">' +
		a +
		"</svg>";
	write(
		join(out, "lane-stack.svg"),
		svg(
			rect(0, 0, 400, 798, bg) +
				mid(200, 29, "Low byte   /   KiCad geometry", 22) +
				panel(15, 45, 370, 345, 26, 93, 370, 345) +
				panel(15, 390, 370, 345, 404, 93, 370, 345) +
				legend(32, 760, "#b9660a", "DQ0") +
				legend(220, 760, teal, "DQ1") +
				mid(200, 787, "Other signals in gray   ·   Same scale", 17, muted),
			400,
			798,
		),
	);
	save("delay", b, 570);
}
