import type { Field } from '@/components/wego/LeadForm';

export const ROLES = ['Artist', 'Producer', 'Writer', 'Vocalist', 'Engineer', 'Host', 'Other'];

export const ACCESS_FIELDS: Field[] = [
  { name: 'name', label: 'Name', required: true },
  { name: 'email', label: 'Email', type: 'email', required: true },
  { name: 'role', label: 'Role', type: 'select', options: ROLES, required: true },
  { name: 'links', label: 'Links', type: 'url', placeholder: 'Your best work' },
  { name: 'make', label: 'What do you want to make in the Studio?', type: 'textarea', required: true },
];

export const APPLY_FIELDS: Field[] = [
  { name: 'name', label: 'Name / artist name', required: true },
  { name: 'email', label: 'Email', type: 'email', required: true },
  { name: 'role', label: 'Role', type: 'select', options: ROLES, required: true },
  { name: 'city', label: 'City' },
  { name: 'links', label: 'Links', full: true, placeholder: 'Music, socials, portfolio' },
  { name: 'genres', label: 'Genres', full: true, placeholder: 'e.g. R&B, drill, gospel, ambient' },
  { name: 'interest', label: 'Interested in', type: 'pills', options: ['Client work', 'Originals', 'Both'] },
  { name: 'about', label: 'Why Wise Two Records?', type: 'textarea', required: true, placeholder: 'Your story, your sound, what you’re building.' },
];

export const BOOKING_FIELDS: Field[] = [
  { name: 'name', label: 'Name', required: true },
  { name: 'email', label: 'Email', type: 'email', required: true },
  { name: 'company', label: 'Company / project' },
  { name: 'date', label: 'Preferred date', type: 'date' },
  { name: 'what', label: 'What are you booking?', type: 'pills', options: ['Roster talent', 'Studio session', 'Live broadcast', 'Podcast recording', 'Media production'], multiple: true },
  { name: 'budget', label: 'Budget range', type: 'select', options: ['Not sure yet', 'Under $1k', '$1k–$5k', '$5k–$15k', '$15k+'] },
  { name: 'details', label: 'Details', type: 'textarea', required: true, placeholder: 'Who, what, where, and when.' },
];

export const CAMPAIGN_FIELDS: Field[] = [
  { name: 'name', label: 'Name', required: true },
  { name: 'email', label: 'Email', type: 'email', required: true },
  { name: 'company', label: 'Company / brand', required: true },
  { name: 'timeline', label: 'Timeline', placeholder: 'e.g. launch in March' },
  { name: 'service', label: 'What do you need?', type: 'pills', multiple: true, options: ['Sponsorship', 'Overlay / ad-read slots', 'Roster collab', 'Ad creative & media buying', 'Marketing campaign', 'Media production', 'Branding'] },
  { name: 'budget', label: 'Budget range', type: 'select', options: ['Not sure yet', 'Under $2.5k', '$2.5k–$10k', '$10k–$50k', '$50k+'] },
  { name: 'details', label: 'Goals', type: 'textarea', required: true, placeholder: 'Audience, outcome, and anything we should know.' },
];

export const COMMISSION_FIELDS: Field[] = [
  { name: 'name', label: 'Name', required: true },
  { name: 'email', label: 'Email', type: 'email', required: true },
  { name: 'company', label: 'Company / project' },
  { name: 'deadline', label: 'Deadline', type: 'date' },
  { name: 'use', label: 'What is it for?', type: 'pills', multiple: true, options: ['Ad / commercial', 'Sonic logo / jingle', 'Podcast intro', 'Stream package', 'Artist release', 'Other'] },
  { name: 'sound', label: 'Sound & references', full: true, placeholder: 'Genre, mood, references, length' },
  { name: 'budget', label: 'Budget range', type: 'select', options: ['Not sure yet', 'Under $500', '$500–$2k', '$2k–$5k', '$5k+'] },
  { name: 'details', label: 'Brief', type: 'textarea', required: true, placeholder: 'Your brand, your audience, and where the music will live.' },
];
