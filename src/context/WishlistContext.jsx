import React, { createContext, useContext, useEffect, useState } from 'react';
import { doc, getDoc, setDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './AuthContext';
import { toast } from 'react-toastify';

const WishlistContext = createContext();
export const useWishlist = () => useContext(WishlistContext);

export const WishlistProvider = ({ children }) => {
  const { user } = useAuth();
  const [wishlistItems, setWishlistItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // 🔄 Load wishlist from Firestore or localStorage
  useEffect(() => {
    const loadWishlist = async () => {
      setLoading(true);
      try {
        if (user) {
          // 1. Try Firestore first
          const wishlistRef = doc(db, 'wishlists', user.uid);
          const snap = await getDoc(wishlistRef);
          
          if (snap.exists()) {
            setWishlistItems(snap.data().items || []);
          } else {
            // 2. Fallback to localStorage for existing data
            const localItems = JSON.parse(localStorage.getItem('wishlist') )|| [];
            if (localItems.length > 0) {
              setWishlistItems(localItems);
              // Migrate to Firestore
              await setDoc(wishlistRef, { items: localItems });
              localStorage.removeItem('wishlist');
            }
          }
        } else {
          // 3. Guest mode (localStorage only)
          const localItems = JSON.parse(localStorage.getItem('wishlist') || '[]');
          setWishlistItems(localItems);
        }
      } catch (error) {
        console.error('Wishlist load error:', error);
        toast.error('Failed to load wishlist');
      } finally {
        setLoading(false);
      }
    };

    loadWishlist();
  }, [user]);

  // 💾 Auto-save when wishlist changes
  useEffect(() => {
    const saveWishlist = async () => {
      try {
        if (user) {
          const wishlistRef = doc(db, 'wishlists', user.uid);
          await setDoc(wishlistRef, { items: wishlistItems });
        }
        // Always save to localStorage
        localStorage.setItem('wishlist', JSON.stringify(wishlistItems));
      } catch (error) {
        console.error('Wishlist save error:', error);
        toast.error('Failed to sync wishlist');
      }
    };

    // Debounce saves to prevent excessive writes
    const timer = setTimeout(saveWishlist, 500);
    return () => clearTimeout(timer);
  }, [wishlistItems, user]);

  // ➕ Add to wishlist (optimistic update)
  const addToWishlist = async (product) => {
    if (!product.id) return;

    setWishlistItems(prev => {
      const exists = prev.some(item => item.id === product.id);
      if (exists) {
        toast.info('Item already in wishlist');
        return prev;
      }
      toast.success('Added to wishlist');
      return [...prev, product];
    });
  };

  // ❌ Remove from wishlist
  const removeFromWishlist = async (productId) => {
    setWishlistItems(prev => {
      const updated = prev.filter(item => item.id !== productId);
      if (updated.length !== prev.length) {
        toast.success('Removed from wishlist');
      }
      return updated;
    });
  };

  // ✅ Check if item exists
  const isInWishlist = (productId) => {
    return wishlistItems.some(item => item.id === productId);
  };

  // 🔄 Merge guest wishlist after login
  const mergeGuestWishlist = async (guestItems) => {
    if (!user || !guestItems.length) return;
    
    try {
      const wishlistRef = doc(db, 'wishlists', user.uid);
      await setDoc(wishlistRef, {
        items: arrayUnion(...guestItems)
      }, { merge: true });
      
      setWishlistItems(prev => [
        ...new Map([...prev, ...guestItems].map(item => [item.id, item])).values()
      ]);
    } catch (error) {
      console.error('Merge error:', error);
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        addToWishlist,
        removeFromWishlist,
        isInWishlist,
        loading,
        mergeGuestWishlist
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};