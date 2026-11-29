/** Map API status / workflow to student-facing labels */

export function displayStatus(status) {

  if (status === 'Referred' || status === 'Closed') return { label: 'Referred', tone: 'success' };

  if (status === 'Declined' || status === 'Rejected') return { label: 'Declined', tone: 'danger' };

  if (status === 'Improvements Requested') {

    return { label: 'Improvements Requested', tone: 'pending' };

  }

  if (

    status === 'Approved' ||

    status === 'Forwarded To Alumni' ||

    status === 'Alumni Review' ||

    status === 'Admin Review'

  ) {

    return { label: status, tone: 'pending' };

  }

  return { label: status || 'In review', tone: 'pending' };

}



export function statsFromRequests(requests = []) {

  const total = requests.length;

  const referred = requests.filter((r) => r.status === 'Referred' || r.status === 'Closed').length;

  const rejected = requests.filter((r) => r.status === 'Declined' || r.status === 'Rejected').length;

  const inReview = total - referred - rejected;

  return { total, inReview, referred, rejected };

}



export function filterRequests(requests, query) {

  if (!query?.trim()) return requests;

  const q = query.toLowerCase();

  return requests.filter(

    (r) =>

      r.company?.toLowerCase().includes(q) ||

      r.role?.toLowerCase().includes(q) ||

      r.jobTitle?.toLowerCase().includes(q) ||

      r.jobId?.toLowerCase().includes(q)

  );

}



export function relativeTime(dateStr) {

  const diff = Date.now() - new Date(dateStr).getTime();

  const mins = Math.floor(diff / 60000);

  if (mins < 60) return `${Math.max(1, mins)}m ago`;

  const hrs = Math.floor(mins / 60);

  if (hrs < 24) return `${hrs}h ago`;

  const days = Math.floor(hrs / 24);

  return `${days}d ago`;

}



export const ADMIN_FILTERS = [

  { key: 'all', label: 'All' },

  { key: 'admin_review', label: 'Admin Review' },

  { key: 'improvement', label: 'Improvement' },

  { key: 'verified', label: 'Approved' },

  { key: 'alumni_review', label: 'Alumni Review' },

  { key: 'accepted', label: 'Approved' },

  { key: 'rejected', label: 'Declined' },

  { key: 'referred', label: 'Referred' },

];



export function adminStatusTone(label) {

  if (label === 'Referred' || label === 'Closed') return 'success';

  if (label === 'Rejected') return 'danger';

  if (label === 'Admin Reviewed' || label === 'Forwarded To Alumni' || label === 'Alumni Review') {

    return 'info';

  }

  if (label === 'Improvements Requested') return 'warning';

  return 'pending';

}


