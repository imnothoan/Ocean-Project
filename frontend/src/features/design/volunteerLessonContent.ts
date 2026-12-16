// Lesson text follows Figma frames 1335:4425, 1335:4572 and 1335:4756.
// Each section is a list of blocks; the block type decides how VolunteerTraining draws it.
export type LessonBlock =
  | { type: 'list'; marker: 'check' | 'warning' | 'bullet' | 'number'; heading?: string; lines: string[] }
  | { type: 'note'; text: string; lead?: string }
  | { type: 'important'; label: string; text: string }
  | { type: 'levels'; items: { name: string; level: 'Low' | 'Medium'; text: string }[] }
  | { type: 'actions'; tone: 'dont' | 'do'; label: string; lines: string[] }
  | { type: 'rules'; lines: string[] }
  | { type: 'chips'; heading: string; lines: string[] };

export type LessonSection = { title: string; tag?: string; blocks: LessonBlock[] };

export const volunteerLessons: LessonSection[][] = [
  [
    {
      title: 'Image Check',
      blocks: [
        {
          type: 'list',
          marker: 'check',
          heading: 'Valid images must:',
          lines: [
            'Be clear, not blurry or obscured.',
            'Include surrounding context to identify the area.',
            'Accurately reflect the pollution status at reporting time.',
          ],
        },
        {
          type: 'list',
          marker: 'warning',
          heading: 'Further verification needed if:',
          lines: [
            'Image is too dark or objects are unrecognizable.',
            'Multiple reports use the exact same image.',
          ],
        },
      ],
    },
    {
      title: 'Location Check',
      blocks: [
        {
          type: 'list',
          marker: 'bullet',
          lines: [
            'Cross-reference GPS coordinates with map location.',
            'Verify area names, beaches, or landmarks.',
            'If discrepancies exist, request confirmation from the reporter.',
          ],
        },
      ],
    },
    {
      title: 'Severity Assessment',
      blocks: [
        {
          type: 'levels',
          items: [
            {
              name: 'Small Group',
              level: 'Low',
              text: 'Scattered domestic waste. Small affected area, no hazardous materials.',
            },
            {
              name: 'Event Organization',
              level: 'Medium',
              text: 'Large volume of waste, wide area. Requires more manpower and specialized gear.',
            },
          ],
        },
        {
          type: 'note',
          lead: 'Note',
          text: 'Evaluation must consider the affected area, waste types, and environmental context, not just overall weight.',
        },
      ],
    },
  ],
  [
    {
      title: 'Site Survey',
      blocks: [
        {
          type: 'list',
          marker: 'bullet',
          lines: [
            'Identify the area to be cleaned on the map.',
            'Check the waste condition and accessibility.',
            'Monitor tide schedules and weather forecasts.',
          ],
        },
        { type: 'note', text: 'Prioritize time slots that fit safety conditions and the tide schedule.' },
      ],
    },
    {
      title: 'Preparation',
      blocks: [
        {
          type: 'list',
          marker: 'bullet',
          lines: [
            'Estimate the number of volunteers.',
            'Prepare suitable gloves, litter pickers and collection bags.',
            'Plan how to sort, transport and process the collected waste.',
            'Prepare drinking water, a first-aid kit and communication devices.',
          ],
        },
      ],
    },
    {
      title: 'Check-in & Kick-off',
      blocks: [
        {
          type: 'list',
          marker: 'bullet',
          lines: [
            'Generate a QR check-in code for participants.',
            'Brief everyone on safety rules before starting.',
            'Split into groups and assign activity zones.',
            'Record the amount of waste collected and update the results.',
          ],
        },
      ],
    },
    {
      title: 'After the Event',
      tag: 'Bonus content',
      blocks: [
        {
          type: 'list',
          marker: 'check',
          lines: [
            'Total up the number of participants.',
            'Update the weight and types of waste collected.',
            'Take before and after photos of the activity.',
            'Submit the completion report to the system.',
          ],
        },
      ],
    },
  ],
  [
    {
      title: 'Marine animal entangled in nets',
      blocks: [
        {
          type: 'list',
          marker: 'number',
          heading: 'HOW TO RESPOND',
          lines: [
            'Keep a safe distance. Do not approach or remove the net on your own.',
            'Take photos from a safe position.',
            "Record the coordinates and the animal's condition.",
            'Notify your Mentor and contact a qualified rescue organization.',
            'Keep the area clear and avoid causing extra stress to the animal.',
          ],
        },
        {
          type: 'important',
          label: 'IMPORTANT',
          text: 'Do not put the animal back into the sea, and do not pull or cut the net until an expert gives guidance.',
        },
      ],
    },
    {
      title: 'Hazardous waste',
      blocks: [
        {
          type: 'actions',
          tone: 'dont',
          label: 'DON’T',
          lines: [
            'Pick up sharp objects with bare hands.',
            'Handle needles, chemicals, batteries or containers with unknown contents.',
          ],
        },
        {
          type: 'actions',
          tone: 'do',
          label: 'DO',
          lines: [
            'Mark the location on the map and notify the person in charge.',
            'Keep other volunteers away from the danger zone.',
          ],
        },
      ],
    },
    {
      title: 'Environmental hazards',
      blocks: [
        {
          type: 'rules',
          lines: [
            'Do not work during dangerous weather warnings.',
            'Do not enter the water without permission or a safety plan',
            'Always stay in a group and within your assigned area.',
          ],
        },
        {
          type: 'chips',
          heading: 'WATCH OUT FOR',
          // Row order: Figma places these as two rows of two chips.
          lines: ['Big waves', 'Strong currents', 'Rising tide', 'Slippery surfaces'],
        },
      ],
    },
  ],
];

// Knowledge test on Q-41 (1335:4216). Copied from VolunteerLists.tsx, where the array is not exported.
// The order of questions and options must match the answer key in SQL private.advance_training:
// array[2,1,3,2,1,3,1,2,3,2] (1-based option number per question). Change both together.
export type QuizQuestion = { question: string; options: [string, string, string] };
export const volunteerQuiz: QuizQuestion[] = [
  {
    question: 'Which report photo is most useful?',
    options: ['A blurred close-up', 'A clear photo with nearby landmarks', 'A picture of another beach'],
  },
  {
    question: 'How should you verify a report location?',
    options: ['Compare the coordinates and landmarks', 'Guess from the title', 'Ignore the coordinates'],
  },
  {
    question: 'What determines pollution severity?',
    options: ['Photo count', 'Time of day', 'Area affected and hazardous material'],
  },
  {
    question: 'What should an organizer check before a cleanup?',
    options: ['Shirt colors', 'Tides, weather and access', 'Number of likes'],
  },
  {
    question: 'How should a cleanup start?',
    options: ['Check in and brief participants', 'Disperse immediately', 'Skip the safety plan'],
  },
  {
    question: 'What belongs in an event recap?',
    options: ['Unverified claims', 'An estimate of signups only', 'Attendance, recovered waste and observations'],
  },
  {
    question: 'Who should handle an entangled animal?',
    options: ['A qualified rescue team', 'The first volunteer on site', 'Any bystander'],
  },
  {
    question: 'What if volunteers find unknown chemicals?',
    options: ['Move them by hand', 'Keep people away and alert the lead', 'Pour them into a bin'],
  },
  {
    question: 'When waves make an area unsafe, what should the group do?',
    options: ['Keep working quickly', 'Work alone', 'Stop and follow the safety plan'],
  },
  {
    question: 'Where should volunteers meet during an incident?',
    options: ['At random points', 'The designated assembly point', 'In the water'],
  },
];
