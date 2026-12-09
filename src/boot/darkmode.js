// Initialize dark mode from localStorage
export default ({ app }) => {
  const savedTheme = localStorage.getItem('qwitter-theme')
  
  if (savedTheme === 'dark') {
    app.$q.dark.set(true)
  } else if (savedTheme === 'light') {
    app.$q.dark.set(false)
  } else {
    // Use system preference if no saved preference
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    app.$q.dark.set(prefersDark)
  }
}
