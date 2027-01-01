// Pick the mode before loading any persistent state. Unknown modes use World 1.
const campaignMode = new URLSearchParams(location.search).get('world') === '2';
