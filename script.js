//document.addEventListener("DOMContentLoaded", function(event) { 

// This will called when the site is loaded
//window.onload = (event) => { //this makes the css load after the page
    document.addEventListener("DOMContentLoaded", function(event) { //i think this makes css load quicker
 const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)")// First check on color scheme based on user local storage
 if(localStorage.getItem('theme') === 'dark' || 'light')
  changeTheme(localStorage.getItem('theme'))
 else {
  if(mediaQuery.matches)
   changeTheme('dark')
  else
   changeTheme('light')
 } // Add listener for real time user colour scheme preference change
 mediaQuery.addListener(e => {
  if(e.matches)
   changeTheme('dark')
  else
   changeTheme('light')
  })
});

// Function to toggle the theme
function toggleTheme() {
 if (document.documentElement.getAttribute('data-theme') === 'dark')
  changeTheme('light')
 else
  changeTheme('dark')
}// Function to change the theme
function changeTheme(theme) {
 document.documentElement.setAttribute('data-theme', theme)
 localStorage.setItem('theme', theme) // Set user theme on local storage
}
//});

fetch('/sidebar.html').then(response => response.text()).then(html => {
            document.getElementById('sidebar-container').innerHTML = html;
        }).catch(error => console.error('ERROR FETCHING SIDEBAR "/sidebar.html" !!!', error));
fetch('/header.html').then(response => response.text()).then(html => {
            document.getElementById('header-container').innerHTML = html;
        }).catch(error => console.error('ERROR FETCHING HEADER "/header.html" !!!', error));
fetch('/footer.html').then(response => response.text()).then(html => {
            document.getElementById('footer-container').innerHTML = html;
        }).catch(error => console.error('ERROR FETCHING FOOTER "/footer.html" !!!', error));

const ambbgm = new Audio('/web-assets/aud/ozowa.mp3');
    ambbgm.play();
    ambbgm.loop = true;
    ambbgm.volume = 0.1