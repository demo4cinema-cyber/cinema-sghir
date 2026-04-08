// auth-firebase.js
import { 
    auth, 
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from './firebase-config.js';

// تسجيل الدخول
async function loginUser(email, password) {
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        // حفظ بيانات المستخدم في localStorage للتخزين المؤقت
        const userData = {
            uid: user.uid,
            email: user.email,
            name: user.displayName || email.split('@')[0],
            emailVerified: user.emailVerified
        };
        localStorage.setItem('cinema_user', JSON.stringify(userData));
        localStorage.setItem('auth_provider', 'firebase');
        
        return { success: true, user: userData };
    } catch (error) {
        let message = 'حدث خطأ في تسجيل الدخول';
        switch (error.code) {
            case 'auth/invalid-email':
                message = 'البريد الإلكتروني غير صحيح';
                break;
            case 'auth/user-disabled':
                message = 'الحساب معطل';
                break;
            case 'auth/user-not-found':
                message = 'المستخدم غير موجود';
                break;
            case 'auth/wrong-password':
                message = 'كلمة المرور غير صحيحة';
                break;
        }
        return { success: false, error: message };
    }
}

// تسجيل مستخدم جديد
async function registerUser(email, password, name) {
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        const userData = {
            uid: user.uid,
            email: user.email,
            name: name || email.split('@')[0],
            emailVerified: user.emailVerified
        };
        localStorage.setItem('cinema_user', JSON.stringify(userData));
        localStorage.setItem('auth_provider', 'firebase');
        
        return { success: true, user: userData };
    } catch (error) {
        let message = 'حدث خطأ في التسجيل';
        switch (error.code) {
            case 'auth/email-already-in-use':
                message = 'البريد الإلكتروني مستخدم بالفعل';
                break;
            case 'auth/invalid-email':
                message = 'البريد الإلكتروني غير صحيح';
                break;
            case 'auth/weak-password':
                message = 'كلمة المرور ضعيفة (يجب أن تكون 6 أحرف على الأقل)';
                break;
        }
        return { success: false, error: message };
    }
}

// تسجيل الخروج
async function logoutUser() {
    try {
        await signOut(auth);
        localStorage.removeItem('cinema_user');
        localStorage.removeItem('auth_provider');
        window.location.href = 'index.html';
        return { success: true };
    } catch (error) {
        console.error('خطأ في تسجيل الخروج:', error);
        return { success: false, error: error.message };
    }
}

// الحصول على المستخدم الحالي
function getCurrentUser() {
    const userStr = localStorage.getItem('cinema_user');
    if (userStr) {
        try {
            return JSON.parse(userStr);
        } catch {
            return null;
        }
    }
    return null;
}

// مراقبة حالة تسجيل الدخول
function onAuthChange(callback) {
    onAuthStateChanged(auth, (user) => {
        if (user) {
            const userData = {
                uid: user.uid,
                email: user.email,
                name: user.displayName || user.email.split('@')[0],
                emailVerified: user.emailVerified
            };
            localStorage.setItem('cinema_user', JSON.stringify(userData));
            callback(userData);
        } else {
            localStorage.removeItem('cinema_user');
            callback(null);
        }
    });
}

// تصدير الدوال
window.firebaseAuth = {
    loginUser,
    registerUser,
    logoutUser,
    getCurrentUser,
    onAuthChange
};