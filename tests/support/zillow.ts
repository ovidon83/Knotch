export type RoleView = {
  option: string;
  recommendation: string;
  cta: string;
  destination: string;
};

export type ClientProfile = {
  url: string;
  iframeTitle: string;
  heading: string;
  heroId: string;
  rolePicker: string;
  faq: { heading: string; question: string; answer: RegExp };
  roleViews: { landlord: RoleView; propertyManager: RoleView; multifamily: RoleView };
  actions: ReadonlyArray<{ name: string; destination: string }>;
  chat: { input: string; send: string };
};

const listing = 'https://www.zillow.com/rental-manager/post-a-listing/';
const sales = 'https://www.zillow.com/rentals-network/contact-sales/';

export const zillow: ClientProfile = {
  url: 'https://www.zillow.com/rentals-network/solutions/',
  iframeTitle: 'Knotch Custom iFrame',
  heading: 'Rental property solutions for every portfolio size',
  heroId: 'section-landing_page__hero',
  rolePicker: 'See how Rentals Network can help you most',
  faq: {
    heading: 'Frequently asked questions',
    question: 'Does it cost money to list a rental?',
    answer: /posting on Zillow Rental Manager is free to start/i,
  },
  roleViews: {
    landlord: {
      option: 'individual landlord',
      recommendation: 'Zillow Rental Manager',
      cta: 'Start my free listing',
      destination: listing,
    },
    propertyManager: {
      option: 'Property manager or large management company',
      recommendation: 'Single Family Advertising',
      cta: 'Contact sales',
      destination: sales,
    },
    multifamily: {
      option: 'multifamily or apartment operator',
      recommendation: 'Multifamily Advertising',
      cta: 'Contact sales',
      destination: sales,
    },
  },
  actions: [
    { name: 'Post your first listing free', destination: listing },
    { name: 'Contact sales', destination: sales },
  ],
  chat: { input: 'Chat message', send: 'Send message' },
};
