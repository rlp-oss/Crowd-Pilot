export interface CatalogSong {
  id: string;
  title: string;
  artist: string;
  genre: string;
  era: string;
  difficulty?: 'Easy' | 'Medium' | 'Challenging';
  lyricsHook?: string;
  trackType: 'karaoke' | 'music' | 'video';
  format: 'cdg+mp3' | 'zip' | 'mp4' | 'mp3' | 'wav' | 'avi' | 'mov';
  bpm?: number;
}

export const KARAOKE_CATALOG: CatalogSong[] = [
  // KARAOKE TRACKS (ZIP, CDG+MP3 & MP4)
  { id: 'k_zip1', title: 'Sweet Child O’ Mine', artist: 'Guns N’ Roses', genre: 'Classic Rock', era: '80s', difficulty: 'Challenging', lyricsHook: 'She’s got a smile that it seems to me, reminds me of childhood memories...', trackType: 'karaoke', format: 'zip', bpm: 125 },
  { id: 'k1', title: 'Don’t Stop Believin’', artist: 'Journey', genre: 'Classic Rock', era: '80s', difficulty: 'Medium', lyricsHook: 'Just a small town girl, livin’ in a lonely world...', trackType: 'karaoke', format: 'cdg+mp3', bpm: 119 },
  { id: 'k2', title: 'Bohemian Rhapsody', artist: 'Queen', genre: 'Rock', era: '70s', difficulty: 'Challenging', lyricsHook: 'Is this the real life? Is this just fantasy?...', trackType: 'karaoke', format: 'mp4', bpm: 72 },
  { id: 'k3', title: 'I Want It That Way', artist: 'Backstreet Boys', genre: 'Pop', era: '90s', difficulty: 'Easy', lyricsHook: 'Tell me why! Ain’t nothin’ but a heartache...', trackType: 'karaoke', format: 'cdg+mp3', bpm: 99 },
  { id: 'k4', title: 'Sweet Caroline', artist: 'Neil Diamond', genre: 'Sing-Along', era: '70s', difficulty: 'Easy', lyricsHook: 'Good times never seemed so good! (So good! So good!)', trackType: 'karaoke', format: 'mp4', bpm: 126 },
  { id: 'k5', title: 'Mr. Brightside', artist: 'The Killers', genre: 'Indie Rock', era: '2000s', difficulty: 'Medium', lyricsHook: 'Coming out of my cage and I’ve been doing just fine...', trackType: 'karaoke', format: 'cdg+mp3', bpm: 148 },
  { id: 'k6', title: 'Livin’ on a Prayer', artist: 'Bon Jovi', genre: 'Classic Rock', era: '80s', difficulty: 'Challenging', lyricsHook: 'Whoa, we’re halfway there! Whoa-oh, livin’ on a prayer!', trackType: 'karaoke', format: 'mp4', bpm: 123 },
  { id: 'k7', title: 'Wannabe', artist: 'Spice Girls', genre: 'Pop', era: '90s', difficulty: 'Easy', lyricsHook: 'If you wanna be my lover, you gotta get with my friends...', trackType: 'karaoke', format: 'cdg+mp3', bpm: 110 },
  { id: 'k8', title: 'Shallow', artist: 'Lady Gaga & Bradley Cooper', genre: 'Pop / Duet', era: '2010s', difficulty: 'Challenging', lyricsHook: 'Tell me somethin’, boy, are you happy in this modern world?...', trackType: 'karaoke', format: 'mp4', bpm: 96 },
  { id: 'k9', title: 'Hey Jude', artist: 'The Beatles', genre: 'Rock Anthem', era: '70s', difficulty: 'Easy', lyricsHook: 'Na-na-na, na-na-na-na, na-na-na-na, Hey Jude!', trackType: 'karaoke', format: 'cdg+mp3', bpm: 75 },
  { id: 'k10', title: 'No Scrubs', artist: 'TLC', genre: 'R&B / 90s', era: '90s', difficulty: 'Easy', lyricsHook: 'No, I don’t want no scrub, a scrub is a guy that can’t get no love...', trackType: 'karaoke', format: 'mp4', bpm: 93 },
  { id: 'k11', title: 'Shake It Off', artist: 'Taylor Swift', genre: 'Pop', era: '2010s', difficulty: 'Easy', lyricsHook: 'Cause the players gonna play, play, play, play, play...', trackType: 'karaoke', format: 'cdg+mp3', bpm: 160 },
  { id: 'k12', title: 'Blinding Lights', artist: 'The Weeknd', genre: 'Synth-Pop', era: '2020s', difficulty: 'Medium', lyricsHook: 'I said, ooh, I’m blinded by the lights...', trackType: 'karaoke', format: 'mp4', bpm: 171 },
  { id: 'k13', title: 'Dancing Queen', artist: 'ABBA', genre: 'Disco / Pop', era: '70s', difficulty: 'Medium', lyricsHook: 'You can dance, you can jive, having the time of your life...', trackType: 'karaoke', format: 'cdg+mp3', bpm: 101 },
  { id: 'k14', title: 'All Star', artist: 'Smash Mouth', genre: 'Alternative Rock', era: '90s', difficulty: 'Easy', lyricsHook: 'Somebody once told me the world is gonna roll me...', trackType: 'karaoke', format: 'mp4', bpm: 104 },
  { id: 'k15', title: 'Since U Been Gone', artist: 'Kelly Clarkson', genre: 'Pop Rock', era: '2000s', difficulty: 'Challenging', lyricsHook: 'Since you been gone, I can breathe for the first time...', trackType: 'karaoke', format: 'cdg+mp3', bpm: 131 },
  { id: 'k16', title: 'Flowers', artist: 'Miley Cyrus', genre: 'Pop Anthem', era: '2020s', difficulty: 'Easy', lyricsHook: 'I can buy myself flowers, write my name in the sand...', trackType: 'karaoke', format: 'mp4', bpm: 118 },
  { id: 'k17', title: 'Wonderwall', artist: 'Oasis', genre: 'Britpop', era: '90s', difficulty: 'Easy', lyricsHook: 'Today is gonna be the day that they’re gonna throw it back to you...', trackType: 'karaoke', format: 'cdg+mp3', bpm: 87 },
  { id: 'k18', title: 'Yeah!', artist: 'Usher ft. Lil Jon & Ludacris', genre: 'Hip-Hop / R&B', era: '2000s', difficulty: 'Medium', lyricsHook: 'Peace up, A-town down! Yeah, yeah, yeah!', trackType: 'karaoke', format: 'mp4', bpm: 105 },
  { id: 'k19', title: 'Take Me Home, Country Roads', artist: 'John Denver', genre: 'Country / Folk', era: '70s', difficulty: 'Easy', lyricsHook: 'Country roads, take me home, to the place I belong...', trackType: 'karaoke', format: 'cdg+mp3', bpm: 82 },
  { id: 'k20', title: 'Man! I Feel Like a Woman!', artist: 'Shania Twain', genre: 'Country Pop', era: '90s', difficulty: 'Medium', lyricsHook: 'Let’s go, girls! The best thing about being a woman...', trackType: 'karaoke', format: 'mp4', bpm: 125 },
  { id: 'k21', title: 'Rolling in the Deep', artist: 'Adele', genre: 'Soul / Pop', era: '2010s', difficulty: 'Challenging', lyricsHook: 'We could have had it all, rolling in the deep...', trackType: 'karaoke', format: 'cdg+mp3', bpm: 105 },
  { id: 'k22', title: 'Espresso', artist: 'Sabrina Carpenter', genre: 'Pop', era: '2020s', difficulty: 'Easy', lyricsHook: 'Now he’s thinkin’ bout me every night, oh, is it that sweet? I guess so...', trackType: 'karaoke', format: 'mp4', bpm: 103 },

  // STRICTLY MUSIC TRACKS (DJ AUDIO, BACKGROUND MP3/WAV)
  { id: 'm1', title: 'One More Time', artist: 'Daft Punk', genre: 'French House / Dance', era: '2000s', trackType: 'music', format: 'mp3', bpm: 123 },
  { id: 'm2', title: 'September', artist: 'Earth, Wind & Fire', genre: 'Funk / Disco', era: '70s', trackType: 'music', format: 'mp3', bpm: 126 },
  { id: 'm3', title: 'Levels', artist: 'Avicii', genre: 'Progressive House', era: '2010s', trackType: 'music', format: 'wav', bpm: 126 },
  { id: 'm4', title: 'Levitating', artist: 'Dua Lipa', genre: 'Nu-Disco / Pop', era: '2020s', trackType: 'music', format: 'mp3', bpm: 103 },
  { id: 'm5', title: 'Can’t Stop the Feeling!', artist: 'Justin Timberlake', genre: 'Dance-Pop', era: '2010s', trackType: 'music', format: 'mp3', bpm: 113 },
  { id: 'm6', title: 'Get Lucky', artist: 'Daft Punk ft. Pharrell Williams', genre: 'Disco / Funk', era: '2010s', trackType: 'music', format: 'wav', bpm: 116 },
  { id: 'm7', title: 'Uptown Funk', artist: 'Mark Ronson ft. Bruno Mars', genre: 'Funk-Pop', era: '2010s', trackType: 'music', format: 'mp3', bpm: 115 },
  { id: 'm8', title: 'Billie Jean', artist: 'Michael Jackson', genre: 'Pop / Dance', era: '80s', trackType: 'music', format: 'mp3', bpm: 117 },

  // MUSIC VIDEOS (REAL ARTISTS, ORIGINAL HD MUSIC VIDEOS)
  { id: 'v1', title: 'Thriller (Official Music Video)', artist: 'Michael Jackson', genre: 'Pop / Visual', era: '80s', trackType: 'video', format: 'mp4', bpm: 118 },
  { id: 'v2', title: '24K Magic (Official Video)', artist: 'Bruno Mars', genre: 'Funk / Pop', era: '2010s', trackType: 'video', format: 'mp4', bpm: 106 },
  { id: 'v3', title: 'I Wanna Dance With Somebody (Video)', artist: 'Whitney Houston', genre: 'Dance-Pop', era: '80s', trackType: 'video', format: 'mp4', bpm: 119 },
  { id: 'v4', title: 'November Rain (Official Video)', artist: 'Guns N’ Roses', genre: 'Classic Rock', era: '90s', trackType: 'video', format: 'mp4', bpm: 79 },
  { id: 'v5', title: 'Hypnotize (Official Music Video)', artist: 'The Notorious B.I.G.', genre: 'Hip-Hop', era: '90s', trackType: 'video', format: 'mp4', bpm: 94 },
  { id: 'v6', title: 'Bad Romance (Official Music Video)', artist: 'Lady Gaga', genre: 'Electropop', era: '2000s', trackType: 'video', format: 'mp4', bpm: 119 },
];
