const axios = require('axios');

async function searchVideos(locationName, maxResults = 5) {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) return { available: false, message: 'YOUTUBE_API_KEY not configured' };

  const { data } = await axios.get('https://www.googleapis.com/youtube/v3/search', {
    params: {
      part: 'snippet',
      q: `${locationName} travel tourism`,
      type: 'video',
      maxResults,
      key: apiKey,
      relevanceLanguage: 'en',
      safeSearch: 'moderate',
    },
    timeout: 8000,
  });

  return {
    available: true,
    videos: data.items.map(item => ({
      videoId: item.id.videoId,
      title: item.snippet.title,
      thumbnail: item.snippet.thumbnails?.medium?.url,
      channel: item.snippet.channelTitle,
      url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
    })),
  };
}

module.exports = { searchVideos };
