/* Background statistics. Based on PS 200C Problem Set 0. */
(function () {
  "use strict";
  // who: everyone tested; D: has the trait; N: does not; flag: what the test says
  var STORIES = [
    { set: "In a future world, some robots look and act exactly like people. A test is used to tell them apart.", D: "robot", Ds: "robots", N: "human", Ns: "humans", who: "individuals" },
    { set: "An online survey uses an automated check to catch bots among its respondents.", D: "bot", Ds: "bots", N: "real person", Ns: "real people", who: "respondents" },
    { set: "A bank runs every transaction through a fraud detector.", D: "fraudulent transaction", Ds: "fraudulent transactions", N: "legitimate transaction", Ns: "legitimate transactions", who: "transactions" },
    { set: "A factory scans every part with a camera that looks for defects.", D: "defective part", Ds: "defective parts", N: "sound part", Ns: "sound parts", who: "parts" }
  ];
  function pick(a, r) { return a[Math.floor(r() * a.length)]; }
  function pc(x) { return +(100 * x).toFixed(4) + "\\%"; }
  function plain(x) { return +(100 * x).toFixed(4) + "%"; }
  function sig(x) { return String(+x.toPrecision(3)); }
  function d(x) { return String(+x.toFixed(6)); }

  var bayes = {
    id: "bayes", title: "Conditional probability and Bayes’ rule",
    blurb: "What a test result does and doesn’t tell you.",
    context: function (r) {
      var s = pick(STORIES, r), se = pick([0.8, 0.85, 0.9, 0.92, 0.95, 0.98], r), fp = pick([0.02, 0.03, 0.04, 0.06, 0.08, 0.1], r), b = pick([0.01, 0.02, 0.03, 0.05, 0.07], r);
      if (Math.abs(se * b / (se * b + fp * (1 - b)) - 0.5) < 0.01) b = 0.03; // keep P(D|+) distinct from its complement
      return {
        s: s, se: se, fp: fp, b: b, pos: se * b + fp * (1 - b),
        label: "sens=" + se + " false flag=" + fp + " base=" + b,
        html: "<p>" + s.set + "</p><ul><li>If it’s given a " + s.D + ", it raises a flag " + plain(se) + " of the time.</li><li>If it’s given a " + s.N + ", it raises a flag " + plain(fp) + " of the time.</li><li>About " + plain(b) + " of all " + s.who + " are " + s.Ds + ".</li></ul><p class='soft'>Write \\(D\\) for “is a " + s.D + "” and \\(+\\) for “is flagged.”</p>"
      };
    },
    questions: [
      { id: "notation", label: "Reading the notation", make: function (r, c) {
        return { type: "choice", prompt: "<p>Which quantity is the " + plain(c.se) + " in the description?</p>",
          options: [
            { html: "\\(P(+ \\mid D)\\)", correct: true, tag: "P(+|D)" },
            { html: "\\(P(D \\mid +)\\)", tag: "reversed the conditioning", msg: "That’s the share of flagged " + c.s.who + " that are " + c.s.Ds + ". The description starts from being given a " + c.s.D + "." },
            { html: "\\(P(+ , D)\\)", tag: "joint instead of conditional", msg: "That’s the share of all " + c.s.who + " that are both " + c.s.Ds + " and flagged." },
            { html: "\\(P(+)\\)", tag: "marginal instead of conditional", msg: "That’s the share of all " + c.s.who + " that are flagged, whatever they are." }],
          hint: "Ask which group the percentage is a share <i>of</i>. That group goes after the bar.",
          solution: "<p>The " + plain(c.se) + " is a share of the " + c.s.Ds + ", so we condition on \\(D\\): \\(P(+ \\mid D) = " + c.se + "\\).</p>" };
      } },
      { id: "total", label: "Overall chance of a flag", make: function (r, c) {
        return { type: "number", prob: true, answer: c.pos, prompt: "<p>What is \\(P(+)\\), the chance that a randomly chosen one of these " + c.s.who + " is flagged?</p>",
          mistakes: [
            { value: c.se * c.b, tag: "left out false flags", msg: "You’ve counted the flagged " + c.s.Ds + ". Some " + c.s.Ns + " are flagged too." },
            { value: c.se + c.fp, tag: "added rates without weighting", msg: "Those two rates apply to different groups, so each needs to be weighted by the size of its group." },
            { value: (c.se + c.fp) / 2, tag: "simple average of rates", msg: "A simple average treats the two groups as equally common." },
            { value: c.se * c.b + c.fp, tag: "false flag rate not weighted", msg: "The false flag rate applies only to the " + c.s.Ns + ", so weight it by their share." }],
          hint: "There are two ways to be flagged: as a " + c.s.D + " or as a " + c.s.N + ". Find the probability of each, then add them.",
          solution: "<p>Use the law of total probability:</p>\\[\\begin{aligned}P(+) &= P(+\\mid D)P(D) + P(+\\mid \\text{not } D)P(\\text{not } D)\\\\ &= (" + c.se + ")(" + c.b + ") + (" + c.fp + ")(" + d(1 - c.b) + ")\\\\ &\\approx " + sig(c.pos) + "\\end{aligned}\\]" };
      } },
      { id: "ppv", label: "Given a flag, chance it’s real", make: function (r, c) {
        var a = c.se * c.b / c.pos;
        return { type: "number", prob: true, answer: a, prompt: "<p>One of these " + c.s.who + " is flagged. What is the probability that it really is a " + c.s.D + "?</p>",
          after: "It’s well below " + plain(c.se) + ", because " + c.s.Ds + " are rare.",
          mistakes: [
            { value: c.se, tag: "reversed the conditioning", msg: "That’s \\(P(+\\mid D)\\). You want \\(P(D\\mid +)\\)." },
            { value: c.se * c.b, tag: "forgot to divide by P(+)", msg: "That’s \\(P(D, +)\\), a share of everyone. You want the share of those flagged." },
            { value: c.se / (c.se + c.fp), tag: "ignored the base rate", msg: "That would be right if the two groups were equally common." },
            { value: 1 - c.fp, tag: "used 1 minus false flag rate", msg: "That’s the chance that a " + c.s.N + " is <i>not</i> flagged." },
            { value: c.b, tag: "used the base rate only", msg: "That’s the chance before seeing the flag." },
            { value: 1 - a, tag: "gave the complement", msg: "That’s the chance it’s a " + c.s.N + "." }],
          hint: "Use Bayes’ rule: \\(P(D\\mid +) = \\dfrac{P(+\\mid D)P(D)}{P(+)}\\). You found the denominator in the last question.",
          solution: "\\[\\begin{aligned}P(D\\mid +) &= \\frac{P(+\\mid D)P(D)}{P(+)}\\\\[4pt] &= \\frac{(" + c.se + ")(" + c.b + ")}{" + d(c.pos) + "} \\approx " + sig(a) + "\\end{aligned}\\]<p>Out of 10,000 " + c.s.who + ", about " + Math.round(1e4 * c.se * c.b) + " would be flagged " + c.s.Ds + " and about " + Math.round(1e4 * c.fp * (1 - c.b)) + " would be wrongly flagged " + c.s.Ns + ".</p>" };
      } },
      { id: "missed", label: "No flag, chance it was missed", make: function (r, c) {
        var n = (1 - c.se) * c.b, a = n / (1 - c.pos);
        return { type: "number", prob: true, answer: a, prompt: "<p>Another one is <i>not</i> flagged. What is the probability that it is actually a " + c.s.D + "?</p>",
          mistakes: [
            { value: 1 - c.se, tag: "reversed the conditioning", msg: "That’s the chance that a " + c.s.D + " is missed, \\(P(-\\mid D)\\). You want \\(P(D\\mid -)\\)." },
            { value: 1 - c.se * c.b / c.pos, tag: "complement of the flagged answer", msg: "That’s about the flagged group. This one wasn’t flagged." },
            { value: (1 - c.se) / (1 - c.se + 1 - c.fp), tag: "ignored the base rate", msg: "That would be right if the two groups were equally common." },
            { value: n / c.pos, tag: "divided by P(+)", msg: "You’re conditioning on <i>not</i> being flagged, so that’s what belongs in the denominator." },
            { value: 1 - a, tag: "gave the complement", msg: "That’s the chance it’s a " + c.s.N + "." }],
          hint: "It’s Bayes’ rule again, with “not flagged” in place of “flagged.” The numerator is the chance of being a " + c.s.D + " <i>and</i> being missed.",
          solution: "\\[\\begin{aligned}P(D\\mid -) &= \\frac{P(-\\mid D)P(D)}{1-P(+)}\\\\[4pt] &= \\frac{(" + d(1 - c.se) + ")(" + c.b + ")}{" + d(1 - c.pos) + "} \\approx " + sig(a) + "\\end{aligned}\\]<p>That’s " + plain(+a.toPrecision(3)) + ", down from " + plain(c.b) + " before the test.</p>" };
      } },
      { id: "baserate", label: "What the base rate does", make: function (r, c) {
        var b2 = 0.3, a = c.se * c.b / c.pos, a2 = c.se * b2 / (c.se * b2 + c.fp * (1 - b2));
        return { type: "choice", prompt: "<p>Now suppose " + plain(b2) + " of these " + c.s.who + " are " + c.s.Ds + ", instead of " + plain(c.b) + ". The test works just as before. What happens to \\(P(D\\mid +)\\)?</p>",
          options: [
            { html: "It goes up.", correct: true, tag: "up" },
            { html: "It stays the same, because the test hasn’t changed.", tag: "thinks base rate is irrelevant", msg: "\\(P(+\\mid D)\\) stays the same, but you’re asking about \\(P(D\\mid +)\\)." },
            { html: "It goes down.", tag: "wrong direction", msg: "Think about who makes up the flagged group when " + c.s.Ds + " are more common." }],
          hint: "Picture everyone who is flagged. What happens to the mix of " + c.s.Ds + " and " + c.s.Ns + " in that group?",
          solution: "<p>With more " + c.s.Ds + " and fewer " + c.s.Ns + ", more of the flags are true ones. Here \\(P(D\\mid +)\\) goes from about " + sig(a) + " to about " + sig(a2) + ".</p>" };
      } },
      { id: "explain", label: "Explaining it in words", type: "written" }
    ]
  };
  Practice.add({ id: "background", title: "Background statistics", intro: "A check on the probability and statistics this course builds on.", parts: [bayes] });
})();
