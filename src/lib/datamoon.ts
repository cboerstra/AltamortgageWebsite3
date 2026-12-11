// Datamoon identifies visitors: it loads LiveIntent's script, which matches the
// browser to a hashed email address, and reports that with the pages viewed.
// It follows the same rule as Google Analytics (see lib/analytics): never where
// borrowers enter or review loan information.
//
// Plain JavaScript so public/quiz-rewards.html can carry the same text; a test
// keeps the two identical.
export const datamoonScript = `
(function () {
  if (window.pixelClientId) return;
  if (window.location.hostname !== "www.altamortgagegroup.net") return;
  if (window.navigator.globalPrivacyControl) return;
  var isPrivate = /^\\/(apply|portal)(\\/|$)/i;
  if (isPrivate.test(window.location.pathname)) return;
  // Datamoon is sent the referring address; application links carry a token.
  if (document.referrer && isPrivate.test(new URL(document.referrer).pathname)) return;
  window.pixelClientId = "altamortgagegroupnet";
  var tag = document.createElement("script");
  tag.async = true;
  tag.src = "https://app.datamoon.com/script?request_id=altamortgagegroupnet&t=" + Date.now();
  var first = document.getElementsByTagName("script")[0];
  first.parentNode.insertBefore(tag, first);
})();
`;
