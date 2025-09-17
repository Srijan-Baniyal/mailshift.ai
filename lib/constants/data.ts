import { NavItem } from '@/types';

export type Product = {
  photo_url: string;
  name: string;
  description: string;
  created_at: string;
  price: number;
  id: number;
  category: string;
  updated_at: string;
};

//Info: The following data is used for the sidebar navigation and Cmd K bar.
export const navItems: NavItem[] = [
  {
    title: 'Dashboard',
    url: '/dashboard',
    icon: 'dashboard',
    isActive: true,
    shortcut: ['d', 'd'],
    items: [
      {
        title: 'Inbox',
        url: '/dashboard',
        icon: 'inbox',
        shortcut: ['i', 'i']
      },
      {
        title: 'Unread',
        url: '/dashboard/unread',
        icon: 'unread',
        shortcut: ['u', 'u']
      },
      {
        title: 'Sent',
        url: '/dashboard/sent',
        icon: 'send',
        shortcut: ['cmd', 's']
      },
      {
        title: 'Drafts',
        url: '/dashboard/drafts',
        icon: 'draft',
        shortcut: ['r', 'r']
      },
      {
        title: 'Spam',
        url: '/dashboard/spam',
        icon: 'spam',
        shortcut: ['a', 'a']
      },
      {
        title: 'Trash',
        url: '/dashboard/trash',
        icon: 'trash',
        shortcut: ['t', 't']
      }
    ]
  },
  {
    title: 'Account',
    url: '#', // Placeholder as there is no direct link for the parent
    icon: 'billing',
    isActive: false,
    items: [
      {
        title: 'Profile',
        url: '/dashboard/profile',
        icon: 'userPen',
        shortcut: ['m', 'm']
      },
      {
        title: 'Login',
        shortcut: ['l', 'l'],
        url: '/',
        icon: 'login'
      }
    ]
  }
];