import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { Search, Star, Ticket, AlertTriangle, X, Play, ArrowUp, Calendar, ListFilter, Film, Heart, User, Users, Clapperboard, ChevronRight, ChevronLeft } from 'lucide-react';

// --- Firebase SDK (Accessing from global window object) ---
// This app assumes Firebase is loaded globally (e.g., via a <script> tag)
// We access it from the window object to avoid build/import issues.
let initializeApp, getAuth, signInAnonymously, onAuthStateChanged, signInWithCustomToken;
let getFirestore, doc, onSnapshot, setDoc, deleteDoc, collection, getDocs, writeBatch, setLogLevel;
let isFirebaseAvailable = false;

if (window.firebase) {
  try {
    initializeApp = window.firebase.app.initializeApp;
    getAuth = window.firebase.auth.getAuth;
    signInAnonymously = window.firebase.auth.signInAnonymously;
    onAuthStateChanged = window.firebase.auth.onAuthStateChanged;
    signInWithCustomToken = window.firebase.auth.signInWithCustomToken;
    
    getFirestore = window.firebase.firestore.getFirestore;
    doc = window.firebase.firestore.doc;
    onSnapshot = window.firebase.firestore.onSnapshot;
    setDoc = window.firebase.firestore.setDoc;
    deleteDoc = window.firebase.firestore.deleteDoc;
    collection = window.firebase.firestore.collection;
    getDocs = window.firebase.firestore.getDocs;
    writeBatch = window.firebase.firestore.writeBatch;
    setLogLevel = window.firebase.firestore.setLogLevel;
    
    isFirebaseAvailable = true; // Flag that services are loaded

  } catch (e) {
    console.error("Firebase services failed to load from window object:", e);
  }
} else {
  console.error("Firebase object not found on window. Please ensure Firebase scripts are loaded.");
}

// --- Firebase Config (Global variables) ---
// These variables are expected to be injected by the environment
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;

// --- Initialize Firebase ---
let app, db, auth;
if (isFirebaseAvailable && initializeApp && Object.keys(firebaseConfig).length > 0) {
  try {
    app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
    // Enable Firestore debug logging
    // setLogLevel('debug');
  } catch (e) {
    console.error("Firebase initialization failed:", e);
    isFirebaseAvailable = false; // Set to false if init fails
  }
} else {
  isFirebaseAvailable = false; // Set to false if no config
  console.error("Firebase configuration is missing or services not loaded. Watchlist will be disabled.");
}

// TMDB Image Base URL
const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500';
const BACKDROP_BASE_URL = 'https://image.tmdb.org/t/p/w1280';
const LOGO_BASE_URL = 'https://image.tmdb.org/t/p/w92';
const PROFILE_BASE_URL = 'https://image.tmdb.org/t/p/w185';
// TMDB API Key
const TMDB_API_KEY = '8eecd00fa585f76780f74e0b21f03458';

// --- Genre List ---
const allGenres = [
  { id: 28, name: "Action" },
  { id: 12, name: "Adventure" },
  { id: 16, name: "Animation" },
  { id: 35, name: "Comedy" },
  { id: 80, name: "Crime" },
  { id: 99, name: "Documentary" },
  { id: 18, name: "Drama" },
  { id: 10751, name: "Family" },
  { id: 14, name: "Fantasy" },
  { id: 36, name: "History" },
  { id: 27, name: "Horror" },
  { id: 10402, name: "Music" },
  { id: 9648, name: "Mystery" },
  { id: 10749, name: "Romance" },
  { id: 878, name: "Science Fiction" },
  { id: 10770, name: "TV Movie" },
  { id: 53, name: "Thriller" },
  { id: 10752, name: "War" },
  { id: 37, name: "Western" }
];

// --- Reusable Hook for Debouncing ---
function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);
  return debouncedValue;
}

// --- Movie Card Component ---
const MovieCard = ({ movie, onClick, onToggleWatchlist, isWatchlisted, isFirebaseReady }) => {
  const posterUrl = movie.poster_path
    ? `${IMAGE_BASE_URL}${movie.poster_path}`
    : 'https://placehold.co/500x750/374151/9ca3af?text=No+Image';

  const rating = movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A';
  const releaseYear = movie.release_date ? new Date(movie.release_date).getFullYear() : 'N/A';

  const handleWatchlistClick = (e) => {
    e.stopPropagation(); // Prevent modal from opening
    onToggleWatchlist(movie);
  };

  return (
    <div 
      className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden transition-all transform hover:scale-105 duration-300 cursor-pointer relative"
      onClick={() => onClick(movie)}
    >
      {/* --- Watchlist Heart (Conditionally Rendered) --- */}
      {isFirebaseReady && (
        <button
          onClick={handleWatchlistClick}
          aria-label={isWatchlisted ? 'Remove from watchlist' : 'Add to watchlist'}
          className="absolute top-2 left-2 z-10 p-2 bg-black bg-opacity-60 rounded-full text-white transition-colors duration-200"
        >
          <Heart 
            size={20}
            className={isWatchlisted ? 'text-red-500 fill-red-500' : 'text-white hover:text-red-400'}
          />
        </button>
      )}

      <div className="relative">
        <img
          src={posterUrl}
          alt={`Poster for ${movie.title}`}
          className="w-full h-auto object-cover aspect-[2/3]"
          onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/500x750/374151/9ca3af?text=No+Image'; }}
        />
        <div className="absolute top-2 right-2 bg-black bg-opacity-70 text-white px-3 py-1 rounded-full text-sm font-bold flex items-center">
          <Star className="w-4 h-4 text-yellow-400 mr-1" />
          {rating}
        </div>
      </div>
      <div className="p-4">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white truncate" title={movie.title}>
          {movie.title}
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
          {releaseYear}
        </p>
        <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-3">
          {movie.overview || 'No overview available.'}
        </p>
      </div>
    </div>
  );
};

// --- Person Card Component ---
const PersonCard = ({ person, onClick }) => {
  const profileUrl = person.profile_path
    ? `${PROFILE_BASE_URL}${person.profile_path}`
    : 'https://placehold.co/185x278/374151/9ca3af?text=No+Image';

  return (
    <div
      className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden transition-all transform hover:scale-105 duration-300 cursor-pointer"
      onClick={() => onClick(person)}
    >
      <img
        src={profileUrl}
        alt={`Profile of ${person.name}`}
        className="w-full h-auto object-cover aspect-[2/3]"
        onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/185x278/374151/9ca3af?text=No+Image'; }}
      />
      <div className="p-4">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white truncate" title={person.name}>
          {person.name}
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
          {person.known_for_department}
        </p>
      </div>
    </div>
  );
};

// --- Movie Card Skeleton Component ---
const MovieCardSkeleton = () => (
  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden animate-pulse">
    <div className="w-full bg-gray-300 dark:bg-gray-700 aspect-[2/3]"></div>
    <div className="p-4">
      <div className="h-6 bg-gray-300 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
      <div className="h-4 bg-gray-300 dark:bg-gray-700 rounded w-1/4 mb-3"></div>
      <div className="h-4 bg-gray-300 dark:bg-gray-700 rounded w-full mb-2"></div>
      <div className="h-4 bg-gray-300 dark:bg-gray-700 rounded w-full mb-2"></div>
      <div className="h-4 bg-gray-300 dark:bg-gray-700 rounded w-2/3"></div>
    </div>
  </div>
);

// --- Horizontal Scrolling Movie List ---
const HorizontalMovieList = ({ title, movies, onMovieClick }) => {
  if (!movies || movies.length === 0) return null;

  const scrollContainerRef = React.useRef(null);

  const scroll = (direction) => {
    if (scrollContainerRef.current) {
      const { scrollLeft, clientWidth } = scrollContainerRef.current;
      const scrollTo = direction === 'left' 
        ? scrollLeft - clientWidth * 0.8
        : scrollLeft + clientWidth * 0.8;
      scrollContainerRef.current.scrollTo({ left: scrollTo, behavior: 'smooth' });
    }
  };

  const getSmallPosterUrl = (path) => {
    return path 
      ? `https://image.tmdb.org/t/p/w300${path}`
      : 'https://placehold.co/300x450/374151/9ca3af?text=No+Image';
  };

  return (
    <div className="my-6">
      <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-3">{title}</h3>
      <div className="relative">
        <button 
          onClick={() => scroll('left')}
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-black bg-opacity-50 hover:bg-opacity-70 text-white p-2 rounded-full transition-opacity disabled:opacity-0"
        >
          <ChevronLeft size={24} />
        </button>
        <div 
          ref={scrollContainerRef}
          className="flex overflow-x-auto gap-4 py-2 scrollbar-hide"
          style={{ scrollSnapType: 'x mandatory' }}
        >
          {movies.map(movie => (
            <div 
              key={movie.id}
              className="flex-shrink-0 w-36 sm:w-48 cursor-pointer transform transition-transform hover:scale-105"
              style={{ scrollSnapAlign: 'start' }}
              onClick={() => onMovieClick(movie)}
            >
              <img
                src={getSmallPosterUrl(movie.poster_path)}
                alt={movie.title}
                className="w-full h-auto aspect-[2/3] rounded-lg shadow-md"
                onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/300x450/374151/9ca3af?text=No+Image'; }}
              />
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200 mt-2 truncate" title={movie.title}>
                {movie.title}
              </p>
            </div>
          ))}
        </div>
        <button 
          onClick={() => scroll('right')}
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-black bg-opacity-50 hover:bg-opacity-70 text-white p-2 rounded-full transition-opacity"
        >
          <ChevronRight size={24} />
        </button>
      </div>
    </div>
  );
};

// --- Movie Details Modal Component ---
const MovieDetailsModal = ({ movie, onClose, onMovieClick, onToggleWatchlist, isWatchlisted, isFirebaseReady }) => {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!movie) return;

    const fetchDetails = async () => {
      setLoading(true);
      setError(null);
      setDetails(null); // Clear previous details
      try {
        // Added recommendations to the API call
        const url = `https://api.themoviedb.org/3/movie/${movie.id}?api_key=${TMDB_API_KEY}&append_to_response=videos,credits,watch/providers,recommendations`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('Failed to fetch movie details.');
        const data = await res.json();
        setDetails(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [movie]); // Re-fetch when the movie prop changes

  const handleBackdropClick = (e) => {
    if (e.target.id === 'modal-backdrop') {
      onClose();
    }
  };
  
  // Helper function to render provider icons
  const renderProviders = (providers, watchLink, title) => {
    if (!providers || providers.length === 0) return null;
    return (
      <div className="mb-3">
        <h4 className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-2">{title}</h4>
        <div className="flex flex-wrap gap-2">
          {providers.map(p => (
            <a href={watchLink || '#'} target="_blank" rel="noopener noreferrer" key={p.provider_id} title={p.provider_name}>
              <img
                src={`${LOGO_BASE_URL}${p.logo_path}`}
                alt={p.provider_name}
                className="w-10 h-10 rounded-lg shadow"
              />
            </a>
          ))}
        </div>
      </div>
    );
  };

  const renderModalContent = () => {
    if (loading) {
      return (
        <div className="flex justify-center items-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      );
    }
    
    if (error) {
      return <div className="p-8 text-center text-red-500">{error}</div>;
    }
    
    if (!details) {
      return <div className="p-8 text-center text-gray-500">No details available.</div>;
    }

    const backdropUrl = details.backdrop_path
      ? `${BACKDROP_BASE_URL}${details.backdrop_path}`
      : 'https://placehold.co/1280x720/1f2937/9ca3af?text=No+Backdrop';
      
    const posterUrl = details.poster_path
      ? `${IMAGE_BASE_URL}${details.poster_path}`
      : 'https://placehold.co/500x750/374151/9ca3af?text=No+Image';

    const trailer = details.videos?.results?.find(v => v.type === 'Trailer' && v.site === 'YouTube');
    const director = details.credits?.crew?.find(c => c.job === 'Director');
    const cast = details.credits?.cast?.slice(0, 6);
    const usProviders = details['watch/providers']?.results?.US;
    const watchLink = usProviders?.link;
    const recommendations = details.recommendations?.results;

    return (
      <>
        {/* --- Backdrop & Trailer --- */}
        <div className="relative w-full aspect-video bg-gray-900">
          <img
            src={backdropUrl}
            alt="Backdrop"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-800 via-transparent"></div>
          {trailer && (
            <a
              href={`https://www.youtube.com/watch?v=${trailer.key}`}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg hover:bg-red-700 transition-colors"
            >
              <Play size={20} /> Watch Trailer
            </a>
          )}
        </div>

        {/* --- Core Details (Poster & Info) --- */}
        <div className="flex flex-col md:flex-row p-6 gap-6">
          <div className="w-full md:w-1/3 flex-shrink-0">
            <img
              src={posterUrl}
              alt="Poster"
              className="w-full h-auto rounded-lg shadow-md"
            />
          </div>
          <div className="w-full md:w-2/3">
            <p className="text-lg text-gray-700 dark:text-gray-300 mb-4">
              {details.overview || 'No overview available.'}
            </p>
            
            <div className="grid grid-cols-2 gap-4 text-sm mb-4">
              <div>
                <strong className="block text-gray-500 dark:text-gray-400">Release Date</strong>
                {details.release_date ? new Date(details.release_date).toLocaleDateString() : 'N/A'}
              </div>
              <div>
                <strong className="block text-gray-500 dark:text-gray-400">Rating</strong>
                {details.vote_average ? `${details.vote_average.toFixed(1)} / 10` : 'N/A'}
              </div>
            	<div>
                <strong className="block text-gray-500 dark:text-gray-400">Runtime</strong>
                {details.runtime ? `${details.runtime} minutes` : 'N/A'}
            	</div>
              <div>
                <strong className="block text-gray-500 dark:text-gray-400">Director</strong>
                {director ? director.name : 'N/A'}
            	</div>
            </div>
            
            <div className="mb-4">
              <strong className="block text-gray-500 dark:text-gray-400 mb-1">Genres</strong>
              <div className="flex flex-wrap gap-2">
                {details.genres.map(g => (
                  <span key={g.id} className="text-xs bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded-full">
                    {g.name}
                  </span>
                ))}
            	</div>
            </div>
            
            <div>
              <strong className="block text-gray-500 dark:text-gray-400 mb-2">Cast</strong>
            	<div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
            	  {cast && cast.map(c => (
            	     <span key={c.cast_id} className="text-sm truncate" title={c.name}>
            	       {c.name}
            	     </span>
            	  ))}
            	</div>
            </div>
            
            {/* --- Where to Watch --- */}
            {usProviders && (
              <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <strong className="block text-gray-500 dark:text-gray-400 mb-2">Where to Watch (US)</strong>
                {renderProviders(usProviders.flatrate, watchLink, 'Streaming')}
                {renderProviders(usProviders.rent, watchLink, 'Rent')}
            	  {renderProviders(usProviders.buy, watchLink, 'Buy')}
            	  {!usProviders.flatrate && !usProviders.rent && !usProviders.buy && (
            	     <p className="text-sm text-gray-500 dark:text-gray-400">No streaming/purchase options found for this region.</p>
            	  )}
          	  </div>
            )}
        	</div>
        </div>

        {/* --- Recommendations --- */}
        <div className="p-6 border-t border-gray-200 dark:border-gray-700">
          <HorizontalMovieList 
            title="You might also like..."
            movies={recommendations}
            onMovieClick={onMovieClick}
          />
        </div>
      </>
    );
  };

  return (
    <div
      id="modal-backdrop"
      onClick={handleBackdropClick}
      className="fixed inset-0 bg-black bg-opacity-80 backdrop-blur-sm flex justify-center items-center z-50 p-4 transition-opacity duration-300"
    >
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* --- Modal Header & Close Button --- */}
        <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700 relative z-10">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white truncate">
            {movie.title}
          </h2>
          <div className="flex items-center gap-4 flex-shrink-0">
            {/* --- Heart Button (Modal) --- */}
            {isFirebaseReady && (
              <button
                onClick={() => onToggleWatchlist(movie)}
                aria-label={isWatchlisted ? 'Remove from watchlist' : 'Add to watchlist'}
                className="p-2 bg-gray-100 dark:bg-gray-700 rounded-full text-white"
              >
                <Heart 
                  size={24}
                  className={isWatchlisted ? 'text-red-500 fill-red-500' : 'text-gray-500 dark:text-gray-400 hover:text-red-400'}
                />
              </button>
            )}
            {/* --- Close Button --- */}
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors"
            >
              <X size={28} />
            </button>
          </div>
        </div>

        {/* --- Modal Body (Scrollable) --- */}
        <div className="flex-1 overflow-y-auto">
          {renderModalContent()}
        </div>
      </div>
    </div>
  );
};

// --- Genre Filter Modal ---
const GenreModal = ({ isOpen, onClose, onApply, selectedGenres }) => {
  const [localSelectedGenres, setLocalSelectedGenres] = useState(new Set(selectedGenres));

  // Sync state when prop changes
  useEffect(() => {
    setLocalSelectedGenres(new Set(selectedGenres));
  }, [selectedGenres, isOpen]); // Re-sync when modal opens

  const handleToggleGenre = (genreId) => {
    setLocalSelectedGenres(prev => {
      const newSet = new Set(prev);
      if (newSet.has(genreId)) {
        newSet.delete(genreId);
      } else {
        newSet.add(genreId);
      }
      return newSet;
    });
  };

  const handleApplyClick = () => {
    onApply(localSelectedGenres);
  };

  const handleClearClick = () => {
    setLocalSelectedGenres(new Set());
  };
  
  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-70 backdrop-blur-sm flex justify-center items-center z-50 p-4"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[70vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">Filter by Genre</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-white">
            <X size={24} />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-3">
          {allGenres.map(genre => {
            const isSelected = localSelectedGenres.has(genre.id);
            return (
              <button
                key={genre.id}
                onClick={() => handleToggleGenre(genre.id)}
                className={`p-3 rounded-lg text-left font-medium transition-colors ${
                  isSelected 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                {genre.name}
              </button>
            );
          })}
        </div>
        
        <div className="flex justify-between items-center p-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={handleClearClick}
            className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-red-500 dark:hover:text-red-400"
          >
            Clear All
          </button>
          <button
            onClick={handleApplyClick}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg shadow"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
};


// --- Filter Controls Component (Live Update) ---
const FilterControls = ({ 
  sortBy, onSortChange, 
  filterYear, onYearChange, 
  onClearFilters,
  viewMode, isFiltered,
  onGenreFilterClick, selectedGenres
}) => {

  const selectedGenreNames = useMemo(() => {
    return allGenres
      .filter(g => selectedGenres.has(g.id))
      .map(g => g.name);
  }, [selectedGenres]);
  
  const genreButtonText = selectedGenreNames.length > 0 
    ? `${selectedGenreNames.length} Genre${selectedGenreNames.length > 1 ? 's' : ''}`
    : 'Filter by Genre';

  return (
    <div className="mb-6 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg">
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        
        {/* --- Filter Inputs --- */}
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-4">
          
          <div className="w-full">
            <label htmlFor="sortBy" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Sort By
            </label>
            <select
              id="sortBy"
              value={sortBy}
              onChange={onSortChange}
              disabled={viewMode === 'searchMovies'}
              className="w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            >
              <option value="popularity.desc">Popularity</option>
              <option value="vote_average.desc">Rating</option>
              <option value="release_date.desc">Newest</option>
              <option value="revenue.desc">Box Office</option>
              <option value="vote_count.desc">Most Voted</option>
              <option value="release_date.asc">Oldest</option>
            </select>
          </div>
          
          <div className="w-full">
            <label htmlFor="filterYear" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Filter by Year
            </label>
            <input
              type="number"
              id="filterYear"
              value={filterYear}
              onChange={onYearChange}
              placeholder="e.g., 2023"
              disabled={viewMode === 'searchMovies'}
              className="w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
              min="1874"
            />
          </div>

          <div className="w-full self-end">
            <button
              onClick={onGenreFilterClick}
              disabled={viewMode === 'searchMovies'}
              className="w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 flex items-center justify-center text-gray-800 dark:text-gray-200"
            >
              <ListFilter size={20} className="mr-2" />
              <span className="truncate" title={selectedGenreNames.join(', ')}>
                {genreButtonText}
              </span>
            </button>
          </div>
        </div>

        {/* --- Action Buttons (No Apply) --- */}
        <div className="flex gap-2 pt-4 md:pt-0 self-end">
          {isFiltered && (
            <button
              onClick={onClearFilters}
              className="w-auto bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-lg shadow transform transition-transform hover:scale-105 flex items-center justify-center"
              aria-label="Clear filters"
            >
              <X size={20} className="mr-0 sm:mr-2" />
              <span className="hidden sm:inline-block">Clear</span>
            </button>
          )}
        </div>

      </div>

      {viewMode === 'searchMovies' && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">Sorting, Year, and Genre filters are disabled during movie search.</p>
        )}
    </div>
  );
};

// --- Pagination Controls Component ---
const PaginationControls = ({ currentPage, totalPages, onPageChange }) => {
  if (totalPages <= 1) return null;
  return (
    <div className="flex justify-center items-center gap-4 mt-8">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        className="px-4 py-2 bg-blue-600 text-white rounded-lg shadow disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors"
      >
        Previous
      </button>
      <span className="text-gray-700 dark:text-gray-300">
        Page {currentPage} of {totalPages > 0 ? totalPages : 1}
      </span>
      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        className="px-4 py-2 bg-blue-600 text-white rounded-lg shadow disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors"
      >
        Next
      </button>
    </div>
  );
};

// --- Back to Top Button Component ---
const BackToTopButton = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      if (window.scrollY > 300) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };
    window.addEventListener('scroll', toggleVisibility);
    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {isVisible && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-6 right-6 bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-full shadow-lg z-40 transition-opacity"
        >
          <ArrowUp size={24} />
        </button>
      )}
    </>
  );
};


// --- Main App Component ---
export default function App() {
  const [searchTerm, setSearchTerm] = useState('');
  const [movies, setMovies] = useState([]);
  const [people, setPeople] = useState([]); // For person search results
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedMovie, setSelectedMovie] = useState(null);
  
  // App state
  const [viewMode, setViewMode] = useState('discover'); // 'discover', 'searchMovies', 'searchPeople', 'watchlist', 'personMovies'
  const [pageTitle, setPageTitle] = useState('Discover Movies');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  
  // Filter state
  const [sortBy, setSortBy] = useState('popularity.desc');
  const [filterYear, setFilterYear] = useState('');
  const [selectedGenres, setSelectedGenres] = useState(new Set());
  const [isGenreModalOpen, setIsGenreModalOpen] = useState(false);
  
  // Search state
  const [searchType, setSearchType] = useState('movies'); // 'movies' or 'people'
  const debouncedSearchTerm = useDebounce(searchTerm, 500);
  const debouncedFilterYear = useDebounce(filterYear, 500); // Debounce year input
  const [personName, setPersonName] = useState(''); // For 'personMovies' title
  
  // Firebase/Watchlist state
  const [isFirebaseReady, setIsFirebaseReady] = useState(isFirebaseAvailable);
  const [userId, setUserId] = useState(null);
  const [watchlist, setWatchlist] = useState(new Set()); // Set of movie IDs
  const [isAuthReady, setIsAuthReady] = useState(false);
  
  // Ref to skip initial filter-based fetch
  const isInitialMount = useRef(true);

  // --- Firebase Authentication Effect ---
  useEffect(() => {
    if (!isFirebaseReady || !auth) {
      console.error("Auth service is not initialized, skipping auth.");
      setIsAuthReady(true); // Proceed without auth
      return;
    }
    
    const signInUser = async () => {
      try {
        if (initialAuthToken) {
          await signInWithCustomToken(auth, initialAuthToken);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Firebase sign-in error:", error);
      }
    };
    
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        setUserId(user.uid);
      } else {
        setUserId(null);
        signInUser(); // Try to sign in again if user gets signed out
      }
      setIsAuthReady(true);
    });
    
    return () => unsubAuth();
  }, [isFirebaseReady]); // Run only when Firebase is ready

  // --- Firestore Watchlist Listener Effect ---
  useEffect(() => {
    if (!isAuthReady || !userId || !db) {
      // Don't fetch until auth is ready and user is signed in
      return;
    }
    
    const docRef = doc(db, `artifacts/${appId}/users/${userId}/watchlist`, 'movies');
    
    const unsubWatchlist = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setWatchlist(new Set(data.movieIds || []));
      } else {
        // No watchlist doc yet
        setWatchlist(new Set());
      }
    }, (error) => {
      console.error("Error listening to watchlist:", error);
    });
    
    return () => unsubWatchlist();
    
  }, [isAuthReady, userId]); // Dependencies

  // --- API Call: Discover Movies ---
  const fetchDiscoverMovies = useCallback(async (page, sort, year, genres) => {
    setLoading(true);
    setError(null);
    setMovies([]);
    setPeople([]);
    window.scrollTo(0, 0);
    
    const genreString = Array.from(genres).join(',');
    let url = `https://api.themoviedb.org/3/discover/movie?api_key=${TMDB_API_KEY}&language=en-US&page=${page}&sort_by=${sort}&with_genres=${genreString}`;
    
    if (year) {
      url += `&primary_release_year=${year}`;
    }

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch movies.');
      const data = await res.json();
      setMovies(data.results);
      setCurrentPage(data.page);
      setTotalPages(Math.min(data.total_pages, 500));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);
  
  // --- API Call: Search Movies ---
  const fetchSearchMovies = useCallback(async (query, page, year) => {
    if (!query) return;
    setLoading(true);
    setError(null);
    setMovies([]);
    setPeople([]);
    window.scrollTo(0, 0);
    
    let url = `https://api.themoviedb.org/3/search/movie?api_key=${TMDB_API_KEY}&language=en-US&query=${encodeURIComponent(query)}&page=${page}&include_adult=false`;
    if (year) {
      url += `&primary_release_year=${year}`;
    }
    
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to search movies.');
      const data = await res.json();
      setMovies(data.results);
      setCurrentPage(data.page);
      setTotalPages(Math.min(data.total_pages, 500));
      if (data.results.length === 0) {
        setError('No movies found for your search term.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // --- API Call: Search People ---
  const fetchSearchPeople = useCallback(async (query, page) => {
    if (!query) return;
    setLoading(true);
    setError(null);
    setMovies([]);
    setPeople([]);
    window.scrollTo(0, 0);
    
    let url = `https://api.themoviedb.org/3/search/person?api_key=${TMDB_API_KEY}&language=en-US&query=${encodeURIComponent(query)}&page=${page}&include_adult=false`;
    
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to search people.');
      const data = await res.json();
      setPeople(data.results);
      setCurrentPage(data.page);
      setTotalPages(Math.min(data.total_pages, 500));
      if (data.results.length === 0) {
        setError('No people found for your search term.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // --- API Call: Get Person's Movies ---
  const fetchPersonMovies = useCallback(async (personId) => {
    setLoading(true);
    setError(null);
    setMovies([]);
    setPeople([]);
    window.scrollTo(0, 0);

    const url = `https://api.themoviedb.org/3/person/${personId}/movie_credits?api_key=${TMDB_API_KEY}&language=en-US`;
    
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch person's movie credits.");
      const data = await res.json();
      
      // Sort by popularity and filter out items without a poster
      const sortedMovies = (data.cast || [])
        .filter(movie => movie.poster_path)
        .sort((a, b) => b.popularity - a.popularity);
        
      setMovies(sortedMovies);
      setTotalPages(0); // No pagination for this view
      if (sortedMovies.length === 0) {
        setError('No movies found for this person.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // --- API Call: Get Watchlist Movies ---
  const fetchWatchlistMovies = useCallback(async () => {
    if (watchlist.size === 0) {
      setMovies([]);
      setPeople([]);
      setError('Your watchlist is empty. Add movies by clicking the heart icon!');
      setLoading(false);
      setTotalPages(0);
      return;
    }

    setLoading(true);
    setError(null);
    setMovies([]);
    setPeople([]);
    window.scrollTo(0, 0);
    
    const moviePromises = Array.from(watchlist).map(movieId => {
      const url = `https://api.themoviedb.org/3/movie/${movieId}?api_key=${TMDB_API_KEY}&language=en-US`;
      return fetch(url).then(res => res.ok ? res.json() : Promise.reject(`Failed to fetch movie ${movieId}`));
    });
    
    try {
      const results = await Promise.allSettled(moviePromises);
      const watchlistMovies = results
        .filter(res => res.status === 'fulfilled')
        .map(res => res.value);
        
      setMovies(watchlistMovies);
      setTotalPages(0); // No pagination
      
      const failedCount = results.filter(res => res.status === 'rejected').length;
      if (failedCount > 0) {
        console.warn(`Failed to fetch ${failedCount} watchlist movies.`);
      }
      
    } catch (err) {
      console.error("Error fetching watchlist:", err);
      setError('Failed to fetch your watchlist movies.');
    } finally {
      setLoading(false);
    }
  }, [watchlist]);

  // --- Effect for Initial Load (Discover) ---
  useEffect(() => {
    // Only fetch discover movies on initial load
    fetchDiscoverMovies(1, sortBy, filterYear, selectedGenres);
  }, []); // Empty array, runs once on mount
  
  // --- Effect for Live Filters (Sort, Year, Genre) ---
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false; // Skip initial mount
      return;
    }
    
    // Only run if we are in discover mode
    if (viewMode === 'discover') {
      setCurrentPage(1); // Reset to page 1
      fetchDiscoverMovies(1, sortBy, debouncedFilterYear, selectedGenres);
    }
    
  }, [sortBy, debouncedFilterYear, selectedGenres]); // Run when these change

  // --- Effect for Debounced Search ---
  useEffect(() => {
    const runSearch = () => {
      if (debouncedSearchTerm) {
        setCurrentPage(1); // Reset page
        if (searchType === 'movies') {
          setViewMode('searchMovies');
          setPageTitle(`Search Results for "${debouncedSearchTerm}"`);
          fetchSearchMovies(debouncedSearchTerm, 1, filterYear); // Pass filterYear
        } else {
          setViewMode('searchPeople');
          setPageTitle(`Search Results for "${debouncedSearchTerm}"`);
          fetchSearchPeople(debouncedSearchTerm, 1);
        }
      } else if (viewMode === 'searchMovies' || viewMode === 'searchPeople') { 
        // Was searching, but search is now empty. Go back to discover.
        setViewMode('discover');
        setPageTitle('Discover Movies');
        setCurrentPage(1);
        fetchDiscoverMovies(1, sortBy, filterYear, selectedGenres); // Revert with current filters
      }
    };
    runSearch();
  }, [debouncedSearchTerm, searchType]); // Removed filterYear dep

  // --- Handlers ---
  // No longer need handleApplyFilters

  const handleClearFilters = () => {
    setSearchTerm('');
    setSortBy('popularity.desc');
    setFilterYear('');
    setSelectedGenres(new Set());
    setCurrentPage(1);
    setViewMode('discover');
    setPageTitle('Discover Movies');
    setSearchType('movies'); // Reset search type
    // Check if we're already at default to avoid double fetch
    if (sortBy !== 'popularity.desc' || filterYear !== '' || selectedGenres.size > 0) {
      // fetchDiscoverMovies will be triggered by the state updates via useEffect
    } else {
      // If already at defaults, manually fetch
      fetchDiscoverMovies(1, 'popularity.desc', '', new Set());
    }
  };
  
  const handlePageChange = (newPage) => {
    if (newPage < 1 || (totalPages > 0 && newPage > totalPages)) return;
    
    if (viewMode === 'discover') {
      fetchDiscoverMovies(newPage, sortBy, filterYear, selectedGenres);
    } else if (viewMode === 'searchMovies' && debouncedSearchTerm) {
      fetchSearchMovies(debouncedSearchTerm, newPage, filterYear);
    } else if (viewMode === 'searchPeople' && debouncedSearchTerm) {
      fetchSearchPeople(debouncedSearchTerm, newPage);
    }
  };

  const handleMovieClick = (movie) => {
    setSelectedMovie(movie);
  };
  
  const handleCloseModal = () => {
    setSelectedMovie(null);
  };
  
  // This function is passed to the modal's recommendations
  const handleModalMovieClick = (movie) => {
    // This will close the current modal and open a new one
    // by triggering the useEffect in MovieDetailsModal
    setSelectedMovie(movie);
  };
  
  const handlePersonClick = (person) => {
    setViewMode('personMovies');
    setPageTitle(`Movies for ${person.name}`);
    setPersonName(person.name); // Save for the title
    setSearchTerm(''); // Clear search
    fetchPersonMovies(person.id);
  };
  
  const handleGenreApply = (newGenres) => {
    setSelectedGenres(newGenres);
    setIsGenreModalOpen(false);
    // The filter useEffect will now pick this change up
  };
  
  const handleShowWatchlist = () => {
    if (!isFirebaseReady) {
      // This is a backup, button should be hidden
      console.error("Firebase not ready.");
      return;
    }
    setViewMode('watchlist');
    setPageTitle('My Watchlist');
    setSearchTerm('');
    fetchWatchlistMovies();
  };
  
  // --- Watchlist Toggle Function ---
  const handleToggleWatchlist = async (movie) => {
    if (!isAuthReady || !userId || !db) {
      console.error("User not signed in or Firebase not ready, cannot modify watchlist.");
      // Optionally show a user-facing error message here
      return;
    }
    
    const newWatchlist = new Set(watchlist);
    const movieId = movie.id; // Ensure we're using the ID
    
    if (newWatchlist.has(movieId)) {
      newWatchlist.delete(movieId);
    } else {
      newWatchlist.add(movieId);
    }
    
    // Optimistically update UI
    setWatchlist(newWatchlist);
    
    // Update Firestore
    const docRef = doc(db, `artifacts/${appId}/users/${userId}/watchlist`, 'movies');
    try {
      // Using setDoc with merge:true is safer than updateDoc if doc might not exist
      await setDoc(docRef, { movieIds: Array.from(newWatchlist) }, { merge: true });
    } catch (error) {
      console.error("Error updating watchlist:", error);
      // Revert UI on error
      setWatchlist(new Set(watchlist)); // Revert to old state
    }
  };

  // --- Derived State ---
  const isFiltered = useMemo(() => {
    return (
      sortBy !== 'popularity.desc' ||
      filterYear !== '' ||
      selectedGenres.size > 0 ||
      viewMode !== 'discover'
    );
  }, [sortBy, filterYear, selectedGenres, viewMode]);

  // --- Render Logic ---
  const renderContent = () => {
    if (loading) {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {Array(10).fill(0).map((_, index) => <MovieCardSkeleton key={index} />)}
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex flex-col items-center justify-center h-64 bg-red-100 dark:bg-red-900 bg-opacity-50 dark:bg-opacity-30 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg text-center">
          <AlertTriangle className="w-12 h-12 mb-4" />
          <p className="text-lg font-semibold">{error}</p>
        </div>
      );
    }

    const contentToRender = (viewMode === 'searchPeople' ? people : movies);
    
    if (contentToRender.length > 0) {
      return (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {viewMode === 'searchPeople' ? (
              people.map(person => (
                <PersonCard 
                  key={person.id}
                  person={person}
                  onClick={handlePersonClick}
                />
              ))
            ) : (
              movies.map((movie) => (
                <MovieCard 
                  key={movie.id} 
                  movie={movie} 
                  onClick={handleMovieClick}
                  onToggleWatchlist={handleToggleWatchlist}
                  isWatchlisted={watchlist.has(movie.id)}
                  isFirebaseReady={isFirebaseReady}
                />
              ))
            )}
          </div>
          {totalPages > 1 && (
            <PaginationControls
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
          )}
        </>
      );
    }
    
    return null; // Error state handles "no results"
  };

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white p-4 sm:p-8">
      {/* --- Modals --- */}
      {selectedMovie && (
        <MovieDetailsModal 
          movie={selectedMovie} 
          onClose={handleCloseModal} 
          onMovieClick={handleModalMovieClick} // Pass handler for recommendations
          onToggleWatchlist={handleToggleWatchlist}
          isWatchlisted={watchlist.has(selectedMovie.id)}
          isFirebaseReady={isFirebaseReady}
        />
      )}
      <GenreModal 
        isOpen={isGenreModalOpen}
        onClose={() => setIsGenreModalOpen(false)}
        onApply={handleGenreApply}
        selectedGenres={selectedGenres}
      />
      
      {/* --- Back to Top --- */}
      <BackToTopButton />

      <div className="max-w-7xl mx-auto">
        <header className="mb-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          
          {/* --- Logo / Home Button --- */}
          <button 
            onClick={handleClearFilters}
            className="flex items-center space-x-3 text-left transition-transform transform hover:scale-105"
            aria-label="Go to homepage"
          >
            <Ticket size={36} className="text-blue-500" />
            <h1 className="text-3xl font-bold">Movie Finder</h1>
          </button>
          
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
            {/* --- Watchlist Button --- */}
            {isFirebaseReady && (
              <button
                onClick={handleShowWatchlist}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg shadow"
              >
                <Heart size={18} />
                <span>My Watchlist</span>
              </button>
            )}
            
            {/* --- Search Area --- */}
            <div className="w-full sm:w-auto">
              <form onSubmit={(e) => e.preventDefault()} className="w-full sm:max-w-xs md:max-w-sm">
                <div className="relative">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={searchType === 'movies' ? "Search for a movie..." : "Search for a person..."}
                    className="w-full pl-10 pr-4 py-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500">
                    <Search className="w-5 h-5" />
                  </span>
                </div>
              </form>
              <div className="flex justify-center gap-4 mt-2">
                <button
                  onClick={() => setSearchType('movies')}
                  className={`text-sm font-medium ${searchType === 'movies' ? 'text-blue-500 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400 hover:text-blue-500'}`}
                >
                  <Clapperboard size={16} className="inline-block mr-1" />
                  Search Movies
                </button>
                <button
                  onClick={() => setSearchType('people')}
                  className={`text-sm font-medium ${searchType === 'people' ? 'text-blue-500 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400 hover:text-blue-500'}`}
                >
                  <Users size={16} className="inline-block mr-1" />
                  Search People
                </button>
              </div>
            </div>
          </div>
        </header>
        
        {/* --- Filters --- */}
        {/* Filters are hidden when viewing watchlist or person's movies */}
        {(viewMode === 'discover' || viewMode === 'searchMovies') && (
          <FilterControls
            sortBy={sortBy}
            onSortChange={(e) => setSortBy(e.target.value)}
            filterYear={filterYear}
            onYearChange={(e) => setFilterYear(e.target.value)}
            onClearFilters={handleClearFilters}
            viewMode={viewMode}
            isFiltered={isFiltered}
            onGenreFilterClick={() => setIsGenreModalOpen(true)}
            selectedGenres={selectedGenres}
          />
        )}
        
        {/* --- Title --- */}
        <h2 className="text-2xl font-semibold mb-6 text-gray-800 dark:text-gray-200">
          {pageTitle}
        </h2>

        {/* --- Main Content --- */}
        <main>
          {renderContent()}
        </main>
      </div>
    </div>
  );
}