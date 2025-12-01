export const mockCurrentUser = {
  id: 'u1',
  name: 'John Doe',
  username: 'johndoe',
  email: 'john.doe@example.com',
  avatar: '👤',
  bio: 'Cellular automata enthusiast. Creator of beautiful patterns.'
};

export const mockChats = [
  { id: 1, name: 'General', type: 'group', avatar: '' },
  { id: 2, name: 'Alice', type: 'direct', avatar: '👩‍💻' },
  { id: 3, name: 'Bob', type: 'direct', avatar: '👨‍🎨' },
  { id: 4, name: 'Pattern Designers', type: 'group', avatar: '' },
];

export const mockChatMessages = [
  { id: 1, chatId: 1, user: 'System', text: 'Welcome to the General channel!' },
  { id: 2, chatId: 1, user: 'Charlie', text: 'Has anyone tried the new oscillator?' },
  
  { id: 3, chatId: 2, user: 'Alice', text: 'Hey! Check out my new glider gun pattern.' },
  { id: 4, chatId: 2, user: 'You', text: 'Wow, that looks amazing! How long did it take?' },
  { id: 5, chatId: 2, user: 'Alice', text: 'A couple of hours of tweaking. The stabilization was tricky.' },
  
  { id: 6, chatId: 3, user: 'Bob', text: 'I love the symmetry. Great work on the forum!' },
  
  { id: 7, chatId: 4, user: 'Dave', text: 'We need to optimize the spaceship render.' },
  { id: 8, chatId: 4, user: 'Eve', text: 'Agreed. I will push a commit later.' },
];

export const mockPosts = [
  {
    id: 1,
    author: { name: 'Alice', avatar: '👩‍💻' },
    title: 'Glider Gun',
    description: 'My implementation of the classic Gosper glider gun. It was tricky to stabilize!',
    likes: 128,
    patternData: [
      {x: 5, y: 1}, {x: 5, y: 2}, {x: 6, y: 1}, {x: 6, y: 2},
      {x: 5, y: 11}, {x: 6, y: 11}, {x: 7, y: 11}, {x: 4, y: 12}, {x: 8, y: 12},
      {x: 3, y: 13}, {x: 9, y: 13}, {x: 3, y: 14}, {x: 9, y: 14}, {x: 6, y: 15},
      {x: 4, y: 16}, {x: 8, y: 16}, {x: 5, y: 17}, {x: 6, y: 17}, {x: 7, y: 17},
      {x: 6, y: 18},
      {x: 3, y: 21}, {x: 4, y: 21}, {x: 5, y: 21}, {x: 3, y: 22}, {x: 4, y: 22},
      {x: 5, y: 22}, {x: 2, y: 23}, {x: 6, y: 23}, {x: 1, y: 25}, {x: 2, y: 25},
      {x: 6, y: 25}, {x: 7, y: 25},
      {x: 3, y: 35}, {x: 4, y: 35}, {x: 3, y: 36}, {x: 4, y: 36}
    ],
    comments: [
        { id: 'c1', user: { name: 'Bob', avatar: '👨‍🎨' }, text: 'Incredible work!' },
        { id: 'c2', user: { name: 'Charlie', avatar: '👨‍🚀' }, text: 'How did you get it so compact?' },
    ]
  },
  {
    id: 2,
    author: { name: 'Bob', avatar: '👨‍🎨' },
    title: 'Pulsar (period 3)',
    description: 'A beautiful and stable oscillator. Looks great at high speeds.',
    likes: 95,
    patternData: [
      {x:14,y:12},{x:15,y:12},{x:16,y:12},{x:20,y:12},{x:21,y:12},{x:22,y:12},
      {x:12,y:14},{x:17,y:14},{x:19,y:14},{x:24,y:14},{x:12,y:15},{x:17,y:15},
      {x:19,y:15},{x:24,y:15},{x:12,y:16},{x:17,y:16},{x:19,y:16},{x:24,y:16},
      {x:14,y:17},{x:15,y:17},{x:16,y:17},{x:20,y:17},{x:21,y:17},{x:22,y:17},
      {x:14,y:19},{x:15,y:19},{x:16,y:19},{x:20,y:19},{x:21,y:19},{x:22,y:19},
      {x:12,y:20},{x:17,y:20},{x:19,y:20},{x:24,y:20},{x:12,y:21},{x:17,y:21},
      {x:19,y:21},{x:24,y:21},{x:12,y:22},{x:17,y:22},{x:19,y:22},{x:24,y:22},
      {x:14,y:24},{x:15,y:24},{x:16,y:24},{x:20,y:24},{x:21,y:24},{x:22,y:24},
    ],
    comments: [
        { id: 'c3', user: { name: 'Alice', avatar: '👩‍💻' }, text: 'So hypnotic!' },
    ]
  }
];