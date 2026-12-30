(() => {
const activate=()=>{const hash=location.hash; if(!/^#reserver-(homme|femme|enfant|techniques)$/.test(hash))return;const target=document.getElementById(hash.slice(1));if(target)target.open=true;};
document.addEventListener("click",e=>{const a=e.target.closest("[data-booking-choice]");if(!a)return;const target=document.getElementById("reserver-"+a.dataset.bookingChoice);if(!target)return;target.open=true;});
window.addEventListener("hashchange",activate);activate();
})();