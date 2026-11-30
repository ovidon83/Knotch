export const aceUrl = 'https://zillow.queen.knotch.com/?embed=1';
export const chat = { input: 'Chat message', send: 'Send message', history: 'Your history' };
export const primaryLinks = {
  listing: { name: /^Post your first listing free\b/, destination: 'https://www.zillow.com/rental-manager/post-a-listing/' },
  sales: { name: /^Contact sales\b/, destination: 'https://www.zillow.com/rentals-network/contact-sales/' },
};

export const initialHeading = 'Rental property solutions for every portfolio size';
export const faqHeading = 'Frequently asked questions';
export const heroSelector = '#section-landing_page__hero';
export const rolePickerName = 'See how Rentals Network can help you most';
export const roles = {
  landlord: {
    option: /individual landlord/i,
    heading: /^Find your next renter/,
    recommendation: 'Zillow Rental Manager',
    action: /^Start my free listing\b/,
    destination: primaryLinks.listing.destination,
  },
  propertyManager: {
    option: /property manager or large management company/i,
    heading: /^Single-family advertising built to fill vacancies/,
    recommendation: 'Single Family Advertising',
    action: primaryLinks.sales.name,
    destination: primaryLinks.sales.destination,
  },
  multifamily: {
    option: /multifamily or apartment operator/i,
    heading: /^Fill units at scale/,
    recommendation: 'Multifamily Advertising',
    action: primaryLinks.sales.name,
    destination: primaryLinks.sales.destination,
  },
};
