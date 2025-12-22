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
    // Этот массив можно оставить пустым, так как CommunityPage берет данные с бэка,
    // но файл mockData.js должен экспортировать эту переменную, чтобы не было ошибки импорта.
];