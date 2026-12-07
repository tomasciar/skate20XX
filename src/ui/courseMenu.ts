import type { CourseStyle } from '../world/config.ts';
import type { EditionSettings } from '../editionSettings.ts';

export function setupCourseMenu(edition: EditionSettings) {
  const url = new URL(location.href);
  const requested = url.searchParams.get('course');
  const course: CourseStyle = requested === 'nyc' || requested === 'classic' ? requested : edition.course;
  const select = document.getElementById('course-select') as HTMLSelectElement;
  select.value = course;
  select.addEventListener('change', () => {
    url.searchParams.set('course', select.value);
    location.assign(url.href);
  });

  if (edition.accent) document.documentElement.style.setProperty('--accent', edition.accent);
  if (edition.boost) document.documentElement.style.setProperty('--boost', '#' + edition.boost.trail.toString(16).padStart(6, '0'));
  const editionLabel = document.getElementById('edition-label')!;
  if (edition.name) {
    editionLabel.textContent = edition.name;
    editionLabel.hidden = false;
  }
  return course;
}
