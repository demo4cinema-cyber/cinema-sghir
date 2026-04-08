// firebase-service.js
import { 
    db,
    collection, 
    doc, 
    getDocs, 
    getDoc, 
    addDoc, 
    updateDoc, 
    deleteDoc,
    query,
    where,
    orderBy,
    limit,
    setDoc
} from './firebase-config.js';

// ============ دوال الأفلام ============

async function getAllMovies() {
    try {
        const moviesRef = collection(db, 'movies');
        const snapshot = await getDocs(moviesRef);
        const movies = [];
        snapshot.forEach(doc => {
            movies.push({ id: doc.id, ...doc.data() });
        });
        return movies;
    } catch (error) {
        console.error('خطأ في جلب الأفلام:', error);
        return [];
    }
}

async function getMovieById(id) {
    try {
        const movieRef = doc(db, 'movies', id);
        const movieDoc = await getDoc(movieRef);
        if (movieDoc.exists()) {
            return { id: movieDoc.id, ...movieDoc.data() };
        }
        return null;
    } catch (error) {
        console.error('خطأ في جلب الفيلم:', error);
        return null;
    }
}

async function addMovie(movieData) {
    try {
        const moviesRef = collection(db, 'movies');
        const docRef = await addDoc(moviesRef, {
            ...movieData,
            createdAt: new Date().toISOString(),
            views: 0
        });
        return { id: docRef.id, ...movieData };
    } catch (error) {
        console.error('خطأ في إضافة الفيلم:', error);
        return null;
    }
}

async function updateMovie(id, movieData) {
    try {
        const movieRef = doc(db, 'movies', id);
        await updateDoc(movieRef, {
            ...movieData,
            updatedAt: new Date().toISOString()
        });
        return { id, ...movieData };
    } catch (error) {
        console.error('خطأ في تحديث الفيلم:', error);
        return null;
    }
}

async function deleteMovie(id) {
    try {
        const movieRef = doc(db, 'movies', id);
        await deleteDoc(movieRef);
        return true;
    } catch (error) {
        console.error('خطأ في حذف الفيلم:', error);
        return false;
    }
}

async function searchMovies(searchTerm) {
    try {
        const movies = await getAllMovies();
        const term = searchTerm.toLowerCase();
        return movies.filter(movie => 
            movie.title.toLowerCase().includes(term) || 
            (movie.description && movie.description.toLowerCase().includes(term)) ||
            (movie.category_ar && movie.category_ar.toLowerCase().includes(term))
        );
    } catch (error) {
        console.error('خطأ في البحث:', error);
        return [];
    }
}

async function getMoviesByCategory(categoryId) {
    try {
        const movies = await getAllMovies();
        return movies.filter(movie => movie.category == categoryId);
    } catch (error) {
        console.error('خطأ في جلب الأفلام حسب التصنيف:', error);
        return [];
    }
}

async function getNewMovies(limitCount = 10) {
    try {
        const movies = await getAllMovies();
        return movies
            .filter(movie => movie.isNew === true)
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, limitCount);
    } catch (error) {
        console.error('خطأ في جلب الأفلام الجديدة:', error);
        return [];
    }
}

async function getTrendingMovies(limitCount = 10) {
    try {
        const movies = await getAllMovies();
        return movies
            .sort((a, b) => (b.views || 0) - (a.views || 0))
            .slice(0, limitCount);
    } catch (error) {
        console.error('خطأ في جلب الأفلام الرائجة:', error);
        return [];
    }
}

async function incrementMovieViews(id) {
    try {
        const movie = await getMovieById(id);
        if (movie) {
            const movieRef = doc(db, 'movies', id);
            await updateDoc(movieRef, { 
                views: (movie.views || 0) + 1 
            });
        }
    } catch (error) {
        console.error('خطأ في تحديث المشاهدات:', error);
    }
}

// ============ دوال المستخدم ============

async function addToFavorites(userId, movieId) {
    try {
        const favoriteRef = doc(db, 'users', userId, 'favorites', movieId);
        await setDoc(favoriteRef, {
            movieId: movieId,
            addedAt: new Date().toISOString()
        });
        return true;
    } catch (error) {
        console.error('خطأ في إضافة المفضلة:', error);
        return false;
    }
}

async function removeFromFavorites(userId, movieId) {
    try {
        const favoriteRef = doc(db, 'users', userId, 'favorites', movieId);
        await deleteDoc(favoriteRef);
        return true;
    } catch (error) {
        console.error('خطأ في إزالة المفضلة:', error);
        return false;
    }
}

async function getFavorites(userId) {
    try {
        const favoritesRef = collection(db, 'users', userId, 'favorites');
        const snapshot = await getDocs(favoritesRef);
        const favorites = [];
        for (const favDoc of snapshot.docs) {
            const movieId = favDoc.data().movieId;
            const movie = await getMovieById(movieId);
            if (movie) favorites.push(movie);
        }
        return favorites;
    } catch (error) {
        console.error('خطأ في جلب المفضلة:', error);
        return [];
    }
}

async function isFavorite(userId, movieId) {
    try {
        const favoriteRef = doc(db, 'users', userId, 'favorites', movieId);
        const favoriteDoc = await getDoc(favoriteRef);
        return favoriteDoc.exists();
    } catch (error) {
        console.error('خطأ في التحقق من المفضلة:', error);
        return false;
    }
}

async function addToWatchHistory(userId, movieId) {
    try {
        const historyRef = collection(db, 'users', userId, 'watchHistory');
        const timestamp = new Date().toISOString();
        
        const q = query(historyRef, where('movieId', '==', movieId));
        const snapshot = await getDocs(q);
        snapshot.forEach(async (doc) => {
            await deleteDoc(doc.ref);
        });
        
        await addDoc(historyRef, {
            movieId: movieId,
            watchedAt: timestamp
        });
        
        return true;
    } catch (error) {
        console.error('خطأ في إضافة سجل المشاهدة:', error);
        return false;
    }
}

async function getWatchHistory(userId, limitCount = 20) {
    try {
        const historyRef = collection(db, 'users', userId, 'watchHistory');
        const q = query(historyRef, orderBy('watchedAt', 'desc'), limit(limitCount));
        const snapshot = await getDocs(q);
        
        const history = [];
        for (const doc of snapshot.docs) {
            const movie = await getMovieById(doc.data().movieId);
            if (movie) history.push(movie);
        }
        return history;
    } catch (error) {
        console.error('خطأ في جلب سجل المشاهدة:', error);
        return [];
    }
}

// تصدير الدوال
export {
    getAllMovies,
    getMovieById,
    addMovie,
    updateMovie,
    deleteMovie,
    searchMovies,
    getMoviesByCategory,
    getNewMovies,
    getTrendingMovies,
    incrementMovieViews,
    addToFavorites,
    removeFromFavorites,
    getFavorites,
    isFavorite,
    addToWatchHistory,
    getWatchHistory
};