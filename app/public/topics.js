/* Explicit topic tags count saved prompts. The catalogue is shared by the UI and tests. */
'use strict';
(function () {
  const groups = [
    { id: 'childhood', title: 'Childhood', topics: [
      { id: 'home', label: 'The home you grew up in', question: 'What do you remember most about the home you grew up in?' },
      { id: 'play', label: 'Games and small adventures', question: 'What did you and your friends do for fun when you were small?' },
      { id: 'neighbourhood', label: 'Your neighbourhood', question: 'Who do you remember from your childhood neighbourhood?' },
    ] },
    { id: 'school', title: 'School & education', topics: [
      { id: 'schoolday', label: 'A day at school', question: 'If you went to school, what was an ordinary day like? If you did not, what filled your days?' },
      { id: 'teachers', label: 'Someone who taught you', question: 'Who taught you something you still remember today?' },
      { id: 'learning', label: 'Learning outside school', question: 'What is something you learned by doing it yourself?' },
    ] },
    { id: 'work', title: 'Career & livelihood', topics: [
      { id: 'firstjob', label: 'Your first work', question: 'What was the first work you did, at home or outside?' },
      { id: 'routine', label: 'An ordinary working day', question: 'What did a normal working morning look like for you?' },
      { id: 'hardship', label: 'Getting through a difficult time', question: 'Is there a difficult time at work you feel comfortable sharing? It is fine to skip.' },
    ] },
    { id: 'family', title: 'Love & family', topics: [
      { id: 'meeting', label: 'Getting to know someone', question: 'How did you first get to know someone important in your life?' },
      { id: 'familyhome', label: 'Making a home', question: 'What do you remember about making a home for your family?' },
      { id: 'connection', label: 'Staying close', question: 'What helps your family feel close, even when you are apart?' },
    ] },
    { id: 'traditions', title: 'Traditions & culture', topics: [
      { id: 'food', label: 'Food worth remembering', question: 'What family food would you like us to learn to make?' },
      { id: 'festivals', label: 'Celebrations together', question: 'How did your family celebrate a festival when you were young?' },
      { id: 'advice', label: 'Something to pass down', question: 'What is something you would like the next generation to remember?' },
    ] },
  ];
  // Curated tags for existing sample chapters. New stories use family-confirmed tags.
  const sampleTags = { am1: ['home'], am2: ['neighbourhood'], am4: ['routine'], am5: ['meeting'], am6: ['familyhome'], am7: ['hardship'], am8: ['connection'], am9: ['advice'], k1: ['meeting'], pa1: ['firstjob'], mm1: ['meeting'] };
  function tagsFor(chapter) { return chapter.topicIds || sampleTags[chapter.id] || []; }
  function coverage(person, drafts) {
    const chapters = (person.ch || []).map(c => ({ ...c, topicIds: tagsFor(c), savedKind: 'chapter' }));
    const published = drafts.filter(d => d.person === person.id && d.status === 'published' && d.origin !== 'rehearsal');
    const stories = [...chapters, ...published];
    return groups.map(group => {
      const topics = group.topics.map(topic => ({ ...topic, stories: stories.filter(s => (s.topicIds || []).includes(topic.id)) }));
      return { ...group, topics, count: topics.filter(t => t.stories.length).length, total: topics.length };
    });
  }
  function choices(selected = []) {
    return `<details class="topic-choices"><summary>Choose topics in this story (optional)</summary>${groups.map(group => `<fieldset><legend>${group.title}</legend>${group.topics.map(topic => `<label><input type="checkbox" name="topicIds" value="${topic.id}" ${selected.includes(topic.id) ? 'checked' : ''}>${topic.label}</label>`).join('')}</fieldset>`).join('')}</details>`;
  }
  globalThis.TopicGuide = { groups, coverage, choices, tagsFor };
})();
