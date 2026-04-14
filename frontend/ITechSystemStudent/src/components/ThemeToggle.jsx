import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import sunIcon from '../assets/theme/sun.png';
import moonIcon from '../assets/theme/moon.png';

const ThemeToggle = () => {
    const [theme, setTheme] = useState(
        localStorage.getItem('theme') || 'light'
    );

    useEffect(() => {
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
        localStorage.setItem('theme', theme);
    }, [theme]);

    const toggleTheme = () => {
        setTheme(theme === 'light' ? 'dark' : 'light');
    };

    return (
        <button
            onClick={toggleTheme}
            className="flex items-center justify-center p-2 rounded-full hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors duration-200 focus:outline-none"
            aria-label="Toggle Theme"
        >
            <AnimatePresence mode="wait" initial={false}>
                <motion.img
                    key={theme === 'dark' ? 'sun' : 'moon'}
                    src={theme === 'dark' ? sunIcon : moonIcon}
                    alt={theme === 'dark' ? "Light Mode" : "Dark Mode"}
                    initial={{ opacity: 0, rotate: -90, scale: 0.5 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: 90, scale: 0.5 }}
                    transition={{ duration: 0.3 }}
                    className="w-6 h-6 object-contain"
                />
            </AnimatePresence>
        </button>
    );
};

export default ThemeToggle;
