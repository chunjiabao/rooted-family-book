/* Topic tag checkboxes — port of TopicGuide.choices(). */
import { groups } from '../lib/topics';

export function TopicChoices({ selected = [] as string[] }: { selected?: string[] }) {
  return (
    <details className="topic-choices">
      <summary>Choose topics in this story (optional)</summary>
      {groups.map(g => (
        <fieldset key={g.id}>
          <legend>{g.title}</legend>
          {g.topics.map(t => (
            <label key={t.id}>
              <input type="checkbox" name="topicIds" value={t.id} defaultChecked={selected.includes(t.id)} />
              {t.label}
            </label>
          ))}
        </fieldset>
      ))}
    </details>
  );
}
