export const seededEvents = [
  {
    id: 2001,
    title: 'Annual Alumni Meetup 2026',
    eventType: 'Meetup',
    organizedBy: 'VCE Alumni Association',
    speakerName: 'Distinguished Alumni & Faculty',
    eventPoster: '',
    startDate: '2026-07-15',
    endDate: '2026-07-15',
    time: '17:00',
    duration: '1 Day',
    mode: 'Offline',
    venue: 'VCE Main Auditorium',
    meetingLink: '',
    shortDescription: 'Reconnect, network, and celebrate alumni achievements.',
    detailedDescription: 'A grand annual gathering for all alumni to reconnect, share experiences, and celebrate milestones. Includes networking, panel discussions, and dinner.',
    agenda: 'Welcome, Networking, Panel, Dinner',
    eligibleBranches: ['CSE', 'IT', 'ECE', 'EEE'],
    yearOfStudy: ['All'],
    prerequisites: '',
    maxParticipants: 500,
    registrationDeadline: '2026-07-10',
    registrationMethod: 'internal',
    externalLink: '',
    fee: '0',
    certificateProvided: false,
    totalPrizePool: '',
    firstPrize: '',
    secondPrize: '',
    thirdPrize: '',
    additionalRewards: '',
    skillsGained: 'Networking, Communication',
    learningOutcomes: 'Alumni engagement and networking',
    perks: 'Networking, dinner, mementos',
    galleryImages: [],
    attachedDocs: [],
    category: 'Social',
    selectedDomains: ['Networking', 'Alumni'],
    featured: true,
    status: 'Upcoming',
    registrationStatus: 'Open',
    participationMode: 'Individual',
    minTeamSize: 1,
    maxTeamSize: 1,
    crossBranch: true,
    crossCollege: true,
    teamDeadline: '',
    teamNamingInstructions: '',
    addRemoveRules: '',
    likes: 0,
    interested: [],
    comments: [],
    bookmarks: [],
    registrations: [],
    teams: [],
    joinRequests: [],
    feedback: [],
    winnerAnnouncement: '',
    winners: { first: '', second: '', third: '' },
    eventSummary: '',
    attendees: [], // alumni who RSVP
    rsvp: [], // { userId, status: 'attend' | 'not attend' }
    adminUpdates: [], // all RSVP and event updates for admin
  },
];

export function isUpcomingEvent(event) {
  const now = new Date();
  const endDate = event.endDate ? new Date(event.endDate) : new Date(event.startDate);
  endDate.setHours(23, 59, 59, 999);
  return endDate >= now;
}

export function sortEventsByStartDate(events) {
  return [...events].sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
}

export function sortEventsByEndDateDesc(events) {
  return [...events].sort((a, b) => new Date(b.endDate || b.startDate) - new Date(a.endDate || a.startDate));
}

export function getIndividualCount(event) {
  return event.registrations?.filter((r) => r.mode === 'Individual').length || 0;
}

export function getTeamCount(event) {
  return event.teams?.length || 0;
}

export function getParticipantCount(event) {
  return (
    (event.registrations?.filter((r) => r.mode === 'Individual').length || 0) +
    (event.teams?.reduce((sum, team) => sum + (team.members?.length || 0), 0) || 0)
  );
}
