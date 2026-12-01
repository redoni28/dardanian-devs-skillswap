// Reusable Artifact Session callback. The slide content is also the offline deck source.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const slides = JSON.parse(readFileSync(new URL('./presentation-slides.json', import.meta.url), 'utf8'));
const navy = '#193549', teal = '#007F8B';

export async function addSlides({ presentation, input }) {
  const text = (slide, value, x, y, w, h, size = 32, color = navy, bold = false) => {
    const shape = slide.shapes.add({ geometry: 'textbox', position: { left: x, top: y, width: w, height: h }, fill: 'none', line: { fill: 'none', width: 0 } });
    shape.text = value;
    shape.text.style = { fontFamily: 'Arial', fontSize: size, color, bold };
    return shape;
  };
  const box = (slide, value, x, y, w, h, size = 27) => {
    const shape = slide.shapes.add({ geometry: 'rect', position: { left: x, top: y, width: w, height: h }, fill: '#E9F4F6', line: { fill: teal, width: 2 } });
    shape.text = value;
    shape.text.style = { fontFamily: 'Arial', fontSize: size, color: navy, alignment: 'center', verticalAlignment: 'middle' };
    return shape;
  };
  const arrow = (slide, a, b, fromSide = 'right', toSide = 'left', style = 'solid') => slide.shapes.connect(a, b, { kind: 'elbow', fromSide, toSide, line: { fill: teal, width: 2, style }, tail: { type: 'arrow' } });
  for (let i = input.start; i < input.end; i++) {
    const spec = slides[i];
    const slide = input.replaceIndex === undefined ? presentation.slides.add({ width: 1280, height: 720 }) : presentation.slides.getItem(input.replaceIndex);
    slide.background.fill = '#FFFFFF';
    text(slide, spec.title, 72, 62, 1136, 96, 49, navy, true);
    text(slide, `SkillSwap / Part 2                                      ${i + 1} / 11`, 72, 658, 1136, 28, 18, '#516C7C');
    slide.speakerNotes.text = `${spec.seconds} seconds. ${spec.notes}`;
    if (i === 2) {
      const labels = ['Browser\nController / View', 'HTTP server', 'Application\nService + States', 'SQLite\nStore'];
      const nodes = labels.map((label, j) => box(slide, label, 72 + j * 290, 218, 266, 110, 27));
      nodes.slice(0, -1).forEach((node, j) => arrow(slide, node, nodes[j + 1]));
      text(slide, 'Coordination and rendering stay separate from booking rules and SQL.', 72, 390, 1120, 100, 36);
      text(slide, 'Node.js 24+ and built-in SQLite replace the Part 1 Spring / PostgreSQL proposal.', 72, 525, 1120, 90, 29, teal);
    } else if (i === 4) {
      const context = box(slide, 'Context\nSessionRequest', 72, 210, 330, 90);
      const state = box(slide, 'State\nSessionState', 680, 210, 400, 90);
      arrow(slide, context, state);
      text(slide, 'Context delegates. Each concrete phase extends SessionState.', 72, 325, 1136, 55, 26, teal);
      ['Pending', 'Accepted', 'Declined', 'Cancelled', 'Completed'].forEach((label, j) => {
        const concrete = box(slide, `${label}State`, 72 + j * 232, 435, 208, 75, 24);
        slide.shapes.connect(concrete, state, { kind: 'elbow', fromSide: 'top', toSide: 'bottom', line: { fill: teal, width: 2 }, tail: { type: 'triangle' } });
      });
      text(slide, 'Five concrete phases supply behavior. The service checks conflicts before saving.', 72, 560, 1136, 68, 30);
    } else if (i === 5) {
      const subject = box(slide, 'Subject\nDashboardSessions', 72, 290, 350, 110);
      const list = box(slide, 'sessionListObserver\nupdate(snapshot)', 710, 205, 475, 95);
      const summary = box(slide, 'sessionSummaryObserver\nupdate(snapshot)', 710, 435, 475, 95);
      arrow(slide, subject, list);
      arrow(slide, subject, summary);
      text(slide, 'publish(snapshot)', 435, 285, 270, 55, 26, teal);
      text(slide, 'Startup subscribes both objects. The service supplies saved sessions and totals.', 72, 570, 1136, 64, 29);
    } else if (i === 6) {
      const contract = box(slide, 'Component contract: search(query, category)', 300, 205, 880, 75, 29);
      const decorator = box(slide, 'TimedListingSearch\nDecorator + ConcreteDecorator', 72, 395, 540, 100, 28);
      const search = box(slide, 'ListingSearch\nConcreteComponent', 760, 395, 420, 100, 28);
      arrow(slide, decorator, search);
      arrow(slide, decorator, contract, 'top', 'bottom', 'dashed');
      arrow(slide, search, contract, 'top', 'bottom', 'dashed');
      text(slide, 'delegates', 625, 430, 145, 50, 24, teal);
      text(slide, 'Optional timing stays separate. Search results and validation rules stay the same.', 72, 565, 1136, 70, 30);
    } else if (i === 7) {
      spec.lines.forEach((line, j) => text(slide, `${j + 1}. ${line}`, 72, 195 + j * 100, 550, 90, 30));
      slide.images.add({ path: fileURLToPath(new URL('./presentation-images/demo-dashboard.png', import.meta.url)), alt: 'Actual verified SkillSwap dashboard, captured by the browser walkthrough', fit: 'contain', position: { left: 665, top: 190, width: 545, height: 420 } });
    } else {
      spec.lines.forEach((line, j) => text(slide, line, 72, 190 + j * 110, 1136, 95, 34, j === 3 ? teal : navy));
    }
  }
  return { slides: presentation.slides.items.length };
}
