const overlaps = (a, b, gap = 0) => a.left < b.right + gap && a.right > b.left - gap
  && a.top < b.bottom + gap && a.bottom > b.top - gap;

// Place the most relevant labels first, keeping their full hit areas apart.
export function layoutBlockLabels(candidates, { width, height, exclusions = [], limit = 28, gap = 7 }) {
  const placed = [];
  const visible = new Set();
  const ordered = [...candidates].sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name));
  for (const candidate of ordered) {
    const box = {
      left: candidate.x - candidate.width / 2, right: candidate.x + candidate.width / 2,
      top: candidate.y - candidate.height / 2, bottom: candidate.y + candidate.height / 2,
    };
    if (box.left < 6 || box.top < 6 || box.right > width - 6 || box.bottom > height - 6) continue;
    if (exclusions.some((other) => overlaps(box, other, 5)) || placed.some((other) => overlaps(box, other, gap))) continue;
    visible.add(candidate.name);
    placed.push(box);
    if (visible.size >= limit) break;
  }
  return visible;
}
