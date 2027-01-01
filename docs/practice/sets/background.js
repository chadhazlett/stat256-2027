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

  /* ---------- expectation and variance (Problem 2, and 5b) ---------- */
  function num(x) { return String(+x.toFixed(4)); }
  function term(k, i, first) { var a = Math.abs(k); return (k < 0 ? (first ? "-" : " - ") : first ? "" : " + ") + (a === 1 ? "" : a) + "X_" + i; }
  var IID = "<p>\\(X_1, X_2, \\dots, X_N\\) are independent draws from the same distribution, \\(p(X)\\).</p>";
  var ev = {
    id: "ev", title: "Expectation and variance", blurb: "Definitions, the rules for combining random variables, and the sample mean.",
    context: function (r) {
      var m = pick([2, 3, 4, 5, 6], r), v = pick([2, 3, 4, 5, 9], r), a = pick([2, 3, 4], r), b = -pick([1, 2, 3], r), c = pick([1, 2, 5], r);
      // Keep wrong answers from coinciding with right ones.
      while (a + b + c < 2 || a * b + b * c + a * c === 0) c++;
      if (v === m) v = 9;
      return { m: m, v: v, a: a, b: b, c: c, n: pick([8, 10, 16, 20, 25], r), expo: r() < 0.5, lin: term(a, 1, true) + term(b, 2) + term(c, 3) };
    },
    questions: [
      { id: "def-mean", label: "Definition of an expectation", make: function () {
        return { type: "choice", prompt: "<p>\\(X\\) is a continuous random variable with density \\(p(X)\\). Which one <i>defines</i> \\(E[X]\\)?</p>", options: [
          { html: "\\(\\int x\\,p(x)\\,dx\\)", correct: true, tag: "right" },
          { html: "\\(\\frac{1}{N}\\sum_{i=1}^{N} X_i\\)", tag: "gave an estimator", msg: "That’s the sample mean, which <i>estimates</i> \\(E[X]\\) from data." },
          { html: "\\(\\int p(x)\\,dx\\)", tag: "left out x", msg: "That’s the total probability, which is always 1." },
          { html: "\\(\\int x^2\\,p(x)\\,dx\\)", tag: "gave the second moment", msg: "That’s \\(E[X^2]\\)." }],
          hint: "It’s an average of the values \\(X\\) can take, weighted by how likely each one is. No sample is involved.",
          solution: "\\[E[X] = \\int x\\,p(x)\\,dx\\]<p>It’s a property of the distribution, so it’s a fixed number. The sample mean is random, because it changes from sample to sample.</p>" };
      } },
      { id: "def-var", label: "Definition of a variance", make: function () {
        return { type: "choice", prompt: "<p>Which one defines \\(\\operatorname{Var}(X)\\)?</p>", options: [
          { html: "\\(E\\big[(X - E[X])^2\\big]\\)", correct: true, tag: "right" },
          { html: "\\(\\big(E[X - E[X]]\\big)^2\\)", tag: "squared outside the expectation", msg: "Work out the inside first: \\(E[X - E[X]]\\) is always 0." },
          { html: "\\(E[X^2]\\)", tag: "left out the centering", msg: "That equals the variance only when \\(E[X]=0\\)." },
          { html: "\\(\\frac{1}{N-1}\\sum_{i=1}^{N} (X_i - \\overline{X})^2\\)", tag: "gave an estimator", msg: "That’s the sample variance, which <i>estimates</i> \\(\\operatorname{Var}(X)\\) from data." }],
          hint: "It’s the average squared distance from the mean. Think about what gets squared, and when.",
          solution: "\\[\\operatorname{Var}(X) = E\\big[(X - E[X])^2\\big]\\]<p>Expanding the square gives the equivalent form \\(E[X^2] - E[X]^2\\).</p>" };
      } },
      { id: "def-cond", label: "Conditional expectation", make: function () {
        return { type: "choice", prompt: "<p>\\(X\\) and \\(Y\\) have joint density \\(p(X,Y)\\). Which one is \\(E[Y \\mid X=x]\\)?</p>", options: [
          { html: "\\(\\int y\\,p(y \\mid x)\\,dy\\)", correct: true, tag: "right" },
          { html: "\\(\\int y\\,p(x, y)\\,dy\\)", tag: "joint instead of conditional", msg: "Close, but \\(p(x,y)\\) isn’t a density for \\(Y\\) at a given \\(x\\). It needs to be divided by \\(p(x)\\)." },
          { html: "\\(\\int y\\,p(y)\\,dy\\)", tag: "marginal instead of conditional", msg: "That’s \\(E[Y]\\), which ignores \\(X\\)." },
          { html: "\\(\\int x\\,p(y \\mid x)\\,dx\\)", tag: "averaged over the wrong variable", msg: "We’re averaging \\(Y\\), with \\(x\\) held fixed." }],
          hint: "It’s an ordinary expectation of \\(Y\\), using the distribution of \\(Y\\) among units with \\(X=x\\).",
          solution: "\\[E[Y \\mid X=x] = \\int y\\,p(y \\mid x)\\,dy\\]<p>where \\(p(y \\mid x) = p(x,y)/p(x)\\).</p>" };
      } },
      { id: "indep", label: "Conditioning under independence", make: function () {
        return { type: "choice", prompt: "<p>If \\(X\\) and \\(Y\\) are independent, what does \\(E[X \\mid Y]\\) reduce to?</p>", options: [
          { html: "\\(E[X]\\)", correct: true, tag: "right" },
          { html: "\\(E[Y]\\)", tag: "wrong variable", msg: "We’re still averaging \\(X\\)." },
          { html: "\\(0\\)", tag: "confused independence with zero mean", msg: "Independence says that \\(Y\\) tells you nothing about \\(X\\). It doesn’t say that \\(X\\) averages zero." },
          { html: "\\(E[X]\\,E[Y]\\)", tag: "confused with E[XY]", msg: "That’s \\(E[XY]\\) under independence." }],
          hint: "Write out the definition. What happens to \\(p(x \\mid y)\\) when the two are independent?",
          solution: "<p>Under independence, \\(p(x \\mid y) = p(x)\\), so</p>\\[\\begin{aligned}E[X \\mid Y=y] &= \\int x\\,p(x \\mid y)\\,dx\\\\ &= \\int x\\,p(x)\\,dx = E[X]\\end{aligned}\\]" };
      } },
      { id: "lin-mean", label: "Mean of a combination", make: function (r, c) {
        var k = c.a + c.b + c.c;
        return { type: "number", exact: true, format: "A number.", label: c.lin + " mean=" + c.m + " var=" + c.v, answer: k * c.m,
          prompt: IID + "<p>Each has mean " + c.m + " and variance " + c.v + ". What is \\(E[" + c.lin + "]\\)?</p>",
          mistakes: [{ value: (c.a - c.b + c.c) * c.m, tag: "dropped the minus sign", msg: "Check the sign on \\(X_2\\)." }, { value: k, tag: "left out the mean", msg: "You’ve added the coefficients. Now bring in the mean." }, { value: k * c.v, tag: "used the variance", msg: "That uses the variance instead of the mean." }],
          hint: "Expectations are linear: constants come out, and the expectation of a sum is the sum of the expectations.",
          solution: "\\[\\begin{aligned}&E[aX_1+bX_2+cX_3]\\\\ &\\quad= (a+b+c)\\,E[X]\\\\ &\\quad= (" + k + ")(" + c.m + ") = " + k * c.m + "\\end{aligned}\\]<p>This would hold even if the draws weren’t independent.</p>" };
      } },
      { id: "lin-var", label: "Variance of a combination", make: function (r, c) {
        var k = c.a * c.a + c.b * c.b + c.c * c.c, s = c.a + c.b + c.c;
        return { type: "number", exact: true, format: "A number.", label: c.lin + " mean=" + c.m + " var=" + c.v, answer: k * c.v,
          prompt: "<p>Same setup: independent draws, each with mean " + c.m + " and variance " + c.v + ". What is \\(\\operatorname{Var}(" + c.lin + ")\\)?</p>",
          mistakes: [{ value: s * c.v, tag: "did not square the coefficients", msg: "Constants come out of a variance squared." }, { value: (c.a - c.b + c.c) * c.v, tag: "did not square the coefficients", msg: "Constants come out of a variance squared." }, { value: s * s * c.v, tag: "squared the sum of coefficients", msg: "Square each coefficient, then add. Adding first would be right if all three were the same draw." }, { value: (c.a * c.a - c.b * c.b + c.c * c.c) * c.v, tag: "subtracted a variance", msg: "Squaring removes the minus sign, so subtracting a random variable still <i>adds</i> variance." }, { value: k * c.v * c.v, tag: "squared the variance", msg: "Square the coefficients, not the variance." }, { value: k, tag: "left out the variance", msg: "Now multiply by the variance of each draw." }],
          hint: "For independent variables, \\(\\operatorname{Var}(aX_1+bX_2) = a^2\\operatorname{Var}(X_1) + b^2\\operatorname{Var}(X_2)\\).",
          solution: "\\[\\begin{aligned}&\\operatorname{Var}(aX_1+bX_2+cX_3)\\\\ &\\quad= (a^2+b^2+c^2)\\operatorname{Var}(X)\\\\ &\\quad= (" + k + ")(" + c.v + ") = " + k * c.v + "\\end{aligned}\\]<p>Independence matters here. Without it there would be covariance terms too.</p>" };
      } },
      { id: "xbar-unbiased", label: "Proof: the sample mean is unbiased", make: function () {
        return { type: "order", n: 5, prompt: IID + "<p>Let \\(\\overline{X} = \\frac{1}{N}\\sum_i X_i\\). Build the proof that \\(\\overline{X}\\) is unbiased for \\(E[X]\\).</p>", steps: [
          { html: "\\(E[\\overline{X}] = E\\big[\\frac{1}{N}\\sum_i X_i\\big]\\)", why: "Definition of the sample mean" },
          { html: "\\(= \\frac{1}{N}\\,E\\big[\\sum_i X_i\\big]\\)", why: "Constants come out" },
          { html: "\\(= \\frac{1}{N}\\sum_i E[X_i]\\)", why: "The expectation of a sum is the sum of the expectations" },
          { html: "\\(= \\frac{1}{N}\\sum_i E[X]\\)", why: "All draws come from the same distribution" },
          { html: "\\(= \\frac{1}{N}\\,N\\,E[X] = E[X]\\)", why: "Add up N copies" },
          { html: "\\(= \\frac{1}{N^2}\\sum_i E[X_i]\\)", why: "Constants come out squared", msg: "Constants come out of a <i>variance</i> squared, but not an expectation." }],
          hint: "Start from the definition of \\(\\overline{X}\\) and move the expectation inward one piece at a time.",
          solution: "<p>This never used independence, only that the draws share a mean.</p>" };
      } },
      { id: "xbar-var", label: "Variance of the sample mean", make: function (r, c) {
        var v = c.expo ? 1 : c.v, n = c.n;
        return { type: "number", format: "Decimal or fraction. Keep three significant digits.", label: (c.expo ? "exponential" : "normal") + " var=" + v + " n=" + n, answer: v / n,
          prompt: "<p>You take the average of " + n + " independent draws from " + (c.expo ? "an exponential distribution with \\(\\lambda = 1\\), which has mean 1 and variance 1" : "a normal distribution with mean " + c.m + " and variance " + v) + ". What is \\(\\operatorname{Var}(\\overline{X})\\)?</p>",
          mistakes: [{ value: v, tag: "gave the variance of one draw", msg: "That’s the variance of a single draw. Averages vary less." }, { value: Math.sqrt(v / n), tag: "gave the standard error", msg: "That’s the standard deviation of \\(\\overline{X}\\), its standard error. The question asks for the variance." }, { value: v / (n * n), tag: "forgot to sum N variances", msg: "The \\(1/N^2\\) is right, but there are \\(N\\) variances to add up." }, { value: v * n, tag: "multiplied by N", msg: "That’s the variance of the <i>sum</i>, not the average." }, { value: v / (n - 1), tag: "divided by N minus 1", msg: "\\(N-1\\) is for estimating a variance from a sample. Here the variance is known." }],
          hint: "Write \\(\\overline{X} = \\frac{1}{N}\\sum_i X_i\\). The constant comes out squared, and independent variances add.",
          solution: "\\[\\begin{aligned}\\operatorname{Var}(\\overline{X}) &= \\tfrac{1}{N^2}\\textstyle\\sum_i \\operatorname{Var}(X_i)\\\\ &= \\tfrac{1}{N^2}\\,N\\operatorname{Var}(X)\\\\ &= \\frac{\\operatorname{Var}(X)}{N} = \\frac{" + v + "}{" + n + "} \\approx " + sig(v / n) + "\\end{aligned}\\]<p>It goes to 0 as \\(N \\rightarrow \\infty\\). The shape of the distribution didn’t matter.</p>" };
      } },
      { id: "se-half", label: "How precision grows with N", make: function () {
        return { type: "choice", prompt: "<p>You want to cut the standard error of \\(\\overline{X}\\) in half. How much more data do you need?</p>", options: [
          { html: "4 times as much", correct: true, tag: "right" },
          { html: "Twice as much", tag: "thinks SE falls with N", msg: "Doubling \\(N\\) halves the <i>variance</i>, not the standard error." },
          { html: "\\(\\sqrt{2}\\) times as much", tag: "inverted the square root", msg: "Write the standard error as \\(\\sigma/\\sqrt{N}\\) and solve for the \\(N\\) that halves it." },
          { html: "More data won’t change it", tag: "confused SE with SD", msg: "That’s true of the standard deviation of \\(X\\) itself, but not of the standard error of its mean." }],
          hint: "The standard error is the square root of \\(\\operatorname{Var}(X)/N\\).",
          solution: "\\[\\frac{\\sigma}{\\sqrt{4N}} = \\frac{1}{2}\\cdot\\frac{\\sigma}{\\sqrt{N}}\\]" };
      } }
    ]
  };

  /* ---------- statistics review (Problem 4) ---------- */
  function tf(claim, options, hint, solution) { return function () { return { type: "choice", prompt: "<p>True or false, and why?</p><div class='scenario'><p>" + claim + "</p></div>", options: options, hint: hint, solution: solution }; }; }
  var truefalse = {
    id: "truefalse", title: "Statistics review: true or false", blurb: "Common claims about OLS, p-values, bias and consistency. Pick the answer with the right reason.", fixed: true,
    questions: [
      { id: "collinear", label: "Perfect collinearity", make: tf("If there is perfect collinearity, the OLS estimator will give biased and inconsistent estimates.", [
        { html: "<b>False.</b> There’s no unique OLS estimate at all, so bias and consistency don’t come into it.", correct: true, tag: "right" },
        { html: "<b>True.</b> The collinear variables confound each other.", tag: "thinks collinearity causes bias", msg: "Collinearity isn’t confounding. Think about whether the estimates can even be computed." },
        { html: "<b>False.</b> The estimates are fine, but their standard errors are larger.", tag: "described imperfect collinearity", msg: "That describes variables that are highly, but not <i>perfectly</i>, collinear." },
        { html: "<b>True.</b> But the problem goes away in large samples.", tag: "thinks more data fixes it", msg: "More data doesn’t help if one column is always an exact function of the others." }],
        "Look at \\((\\mathbf{X}^\\top\\mathbf{X})^{-1}\\). What does perfect collinearity do to it?",
        "<p>With perfect collinearity, \\(\\mathbf{X}^\\top\\mathbf{X}\\) can’t be inverted, and infinitely many coefficient vectors fit equally well. Software usually responds by dropping a variable.</p>") },
      { id: "pvalue", label: "What a large p-value means", make: tf("A very large p-value for an estimated coefficient provides strong evidence that the variable has zero effect on the outcome.", [
        { html: "<b>False.</b> It means the data are compatible with zero, but they may be compatible with large effects too.", correct: true, tag: "right" },
        { html: "<b>True.</b> The p-value is the probability that the true effect is zero.", tag: "p-value as P(null)", msg: "It’s computed <i>assuming</i> the effect is zero, so it can’t be the probability of that." },
        { html: "<b>True.</b> If there were an effect, the p-value would have been small.", tag: "ignored power", msg: "Only if the study were precise enough to detect it." },
        { html: "<b>False.</b> A large p-value means the effect is real but small.", tag: "reads p-value as effect size", msg: "A p-value doesn’t tell you the size of an effect." }],
        "Picture a tiny study with a very wide confidence interval centered near zero.",
        "<p>A noisy study gives large p-values even when the true effect is big. The confidence interval is more informative: it shows which effects the data can’t rule out.</p>") },
      { id: "unbiased", label: "Unbiased versus consistent", make: tf("If an estimator is unbiased, it is also consistent.", [
        { html: "<b>False.</b> It can be right on average and still not settle down as the sample grows.", correct: true, tag: "right" },
        { html: "<b>True.</b> If it’s right on average, more data brings it closer to the truth.", tag: "thinks unbiased implies consistent", msg: "That needs its variance to shrink too. Could an unbiased estimator ignore the extra data?" },
        { html: "<b>False.</b> Consistent estimators are always biased in small samples.", tag: "thinks consistent implies biased", msg: "The sample mean is both unbiased and consistent." },
        { html: "<b>True.</b> The two words mean the same thing.", tag: "thinks they are synonyms", msg: "Unbiasedness is about the average at a fixed \\(N\\). Consistency is about what happens as \\(N\\) grows." }],
        "To estimate \\(E[X]\\), suppose you use only the first observation, \\(X_1\\), however large the sample is.",
        "<p>Using just \\(X_1\\) to estimate \\(E[X]\\) is unbiased, since \\(E[X_1]=E[X]\\). But its variance never shrinks, so it isn’t consistent. The reverse fails too: a consistent estimator can be biased at every finite \\(N\\).</p>") },
      { id: "resid", label: "Residuals and unbiasedness", make: tf("You fit \\(Y_i = X_i^\\top\\beta + \\epsilon_i\\) by OLS. If the OLS residuals are uncorrelated with \\(X\\), the estimate of \\(\\beta\\) is unbiased.", [
        { html: "<b>False.</b> OLS residuals are always uncorrelated with \\(X\\), so this tells us nothing.", correct: true, tag: "right" },
        { html: "<b>True.</b> It shows that \\(E[\\epsilon \\mid X] = 0\\).", tag: "confused residuals with errors", msg: "That assumption is about the errors \\(\\epsilon_i\\), which you don’t observe. Residuals are something else." },
        { html: "<b>True.</b> It rules out omitted variables.", tag: "thinks residuals reveal confounding", msg: "Leave out an important confounder and refit. What would the new residuals look like?" },
        { html: "<b>False.</b> The residuals also need to be normally distributed.", tag: "thinks normality is required", msg: "Unbiasedness doesn’t require normality." }],
        "Look at the OLS first-order condition: \\(\\mathbf{X}^\\top(\\mathbf{Y} - \\mathbf{X}\\hat\\beta) = 0\\).",
        "<p>The first-order condition forces \\(\\mathbf{X}^\\top\\hat\\epsilon = 0\\) in every dataset. Unbiasedness needs \\(E[\\epsilon \\mid X]=0\\), which is about the unobserved errors.</p>") },
      { id: "residuals", label: "Explaining it in words", type: "written" }
    ]
  };

  /* ---------- coverage simulation (Problem 5) ---------- */
  var NS = [6, 20, 50, 500], TC = { 6: 2.571, 20: 2.093, 50: 2.010, 500: 1.965 };
  var DIST = [{ id: "norm", name: "Normal", mu: 5, draw: function () { return 5 + Math.SQRT2 * Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()); } },
    { id: "expo", name: "Exponential", mu: 1, draw: function () { return -Math.log(1 - Math.random()); } }];
  function interval(D, n, crit) { var s = 0, q = 0; for (var i = 0; i < n; i++) { var x = D.draw(); s += x; q += x * x; } var m = s / n, h = crit * Math.sqrt(Math.max(0, (q - n * m * m) / (n - 1)) / n); return [m - h, m + h]; }
  function coverage(D, n, t, reps) { var k = 0, c = t ? TC[n] : 1.96; for (var i = 0; i < reps; i++) { var v = interval(D, n, c); if (v[0] <= D.mu && D.mu <= v[1]) k++; } return k / reps; }
  var res = { z: {}, t: {} };                                // kept between questions
  function simulator(box, unlock) {
    box.innerHTML = "<fieldset><legend class='soft'>Build each interval as mean ± critical value × standard error, using</legend><label><input type='radio' name='crit' value='z' checked>1.96</label><label><input type='radio' name='crit' value='t'>the t critical value</label></fieldset>" +
      "<div class='row'><button type='button' class='run'>Run 5,000 samples per cell</button></div><div class='tab' aria-live='polite'></div>" +
      "<p><label>Look at 40 intervals: <select>" + DIST.map(function (D, i) { return NS.map(function (n) { return "<option value='" + i + "-" + n + "'>" + D.name + ", N = " + n + "</option>"; }).join(""); }).join("") + "</select></label></p><div class='pic'></div>";
    var mode = "z", btn = box.querySelector(".run"), sel = box.querySelector("select");
    function table() {
      var R = res[mode], any = Object.keys(R).length;
      box.querySelector(".tab").innerHTML = "<table><caption>Share of intervals that contain the true mean</caption><thead><tr><th scope='col'>Data</th>" + NS.map(function (n) { return "<th scope='col'>N=" + n + "</th>"; }).join("") + "</tr></thead><tbody>" + DIST.map(function (D) { return "<tr><th scope='row'>" + D.name + "</th>" + NS.map(function (n) { var v = R[D.id + n]; return "<td>" + (v === undefined ? "–" : (100 * v).toFixed(1) + "%") + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>" + (any ? "" : "<p class='soft'>Not run yet.</p>");
    }
    function picture() {
      var p = sel.value.split("-"), D = DIST[+p[0]], n = +p[1], c = mode === "t" ? TC[n] : 1.96, v = [], i;
      for (i = 0; i < 40; i++) v.push(interval(D, n, c));
      var lo = Math.min.apply(0, v.map(function (x) { return x[0]; })), hi = Math.max.apply(0, v.map(function (x) { return x[1]; })), W = 640, pad = 12, X = function (x) { return pad + (x - lo) / (hi - lo) * (W - 2 * pad); }, miss = 0;
      var lines = v.map(function (x, j) { var ok = x[0] <= D.mu && D.mu <= x[1], y = 12 + j * 7; if (!ok) miss++; return "<line class='" + (ok ? "hit" : "miss") + "' stroke-width='2' stroke-linecap='round' x1='" + X(x[0]).toFixed(1) + "' x2='" + X(x[1]).toFixed(1) + "' y1='" + y + "' y2='" + y + "'><title>" + x[0].toFixed(2) + " to " + x[1].toFixed(2) + (ok ? "" : ", misses") + "</title></line>"; }).join("");
      box.querySelector(".pic").innerHTML = "<svg viewBox='0 0 " + W + " 296' role='img' aria-label='" + (40 - miss) + " of 40 simulated intervals contain the true mean'><line class='mu' x1='" + X(D.mu) + "' x2='" + X(D.mu) + "' y1='4' y2='292'/>" + lines + "</svg><p class='soft key'><i></i>Contains the true mean<i class='m'></i>Misses it (" + miss + " of 40). The vertical line is the true mean, " + D.mu + ".</p>";
    }
    box.querySelectorAll("[name=crit]").forEach(function (b) { b.onchange = function () { mode = b.value; table(); picture(); }; });
    sel.onchange = picture;
    btn.onclick = function () {
      var jobs = [], m = mode; DIST.forEach(function (D) { NS.forEach(function (n) { jobs.push([D, n]); }); }); btn.disabled = true; btn.textContent = "Running…";
      (function next() { var j = jobs.shift(); if (!j) { btn.disabled = false; btn.textContent = "Run again"; unlock(m); return; } res[m][j[0].id + j[1]] = coverage(j[0], j[1], m === "t", 5000); if (m === mode) table(); setTimeout(next, 0); })();
    };
    table(); picture();
  }
  var RCODE = "<p>The same thing in R, for one cell:</p><pre>n &lt;- 6\nmu &lt;- 1  # true mean of exp(1)\ncovered &lt;- replicate(5000, {\n  x  &lt;- rexp(n, rate = 1)\n  se &lt;- sd(x) / sqrt(n)\n  abs(mean(x) - mu) &lt;= 1.96 * se\n})\nmean(covered)</pre>";
  var cover = {
    id: "coverage", title: "Confidence intervals by simulation", blurb: "How often does a 95% interval really contain the truth?", fixed: true,
    questions: [
      { id: "meaning", label: "What 95% refers to", make: function () {
        return { type: "choice", prompt: "<p>What should be true of a valid 95% confidence interval for a mean?</p>", options: [
          { html: "If we drew many samples and built an interval from each, about 95% of the intervals would contain the true mean.", correct: true, tag: "right" },
          { html: "Once we’ve computed an interval, there’s a 95% probability that the true mean is inside it.", tag: "probability about a fixed parameter", msg: "In this framework the true mean is fixed, so a computed interval either contains it or doesn’t. The 95% describes the procedure." },
          { html: "About 95% of the observations fall inside it.", tag: "confused with spread of the data", msg: "The interval is about the mean, not individual observations. It shrinks as \\(N\\) grows, but the spread of the data doesn’t." },
          { html: "If we repeated the study, 95% of the new sample means would fall inside this interval.", tag: "confused with replication of means", msg: "This interval is centered on one sample mean, not on the truth." }],
          hint: "What’s random here: the true mean, or the interval?",
          solution: "<p>The interval is random because the sample is. “95%” is its <i>coverage probability</i>: how often intervals built this way contain the truth. Next, you’ll check that by simulation.</p>" };
      } },
      { id: "worst", label: "Where coverage is worst", make: function () {
        return { type: "choice", mount: simulator, needs: "Run the simulation first.", prompt: "<p>We’ll draw samples from a normal distribution (mean 5, variance 2) and an exponential one (\\(\\lambda=1\\), so mean 1), at four sample sizes. Each cell builds 5,000 intervals and counts how many contain the true mean.</p><p><b>Run it with 1.96. Where is coverage furthest below 95%?</b></p>", options: [
          { html: "Exponential, \\(N=6\\)", correct: true, tag: "right" },
          { html: "Normal, \\(N=6\\)", tag: "picked normal, small N", msg: "That’s below 95%, but there’s a lower one." },
          { html: "Exponential, \\(N=500\\)", tag: "picked large N", msg: "Look at how the coverage changes across that row." },
          { html: "They’re all at 95%, give or take some noise", tag: "thinks all cover at 95%", msg: "With 5,000 samples, chance moves each number by only about a point at most. Look at the \\(N=6\\) column." }],
          hint: "Compare the two rows in the \\(N=6\\) column.",
          solution: "<p>With 1.96 and \\(N=6\\), coverage is a little under 90% for normal data and about 83% for exponential data. By \\(N=500\\), both are close to 95%.</p>" + RCODE };
      } },
      { id: "tcrit", label: "What the t critical value fixes", make: function () {
        return { type: "choice", mount: simulator, needs: "Choose the t critical value and run the simulation first.", needsMode: "t", prompt: "<p><b>Now choose the t critical value and run it. What does that fix at \\(N=6\\)?</b></p>", options: [
          { html: "It fixes the normal data, but the exponential data still fall short of 95%.", correct: true, tag: "right" },
          { html: "It brings both up to 95%.", tag: "thinks t fixes everything", msg: "Check the exponential row again." },
          { html: "It fixes the exponential data, but not the normal data.", tag: "reversed the two", msg: "Check which row reaches 95%." },
          { html: "It changes nothing.", tag: "thinks t makes no difference", msg: "At \\(N=6\\) the critical value goes from 1.96 to 2.57. Make sure you’ve selected it and run it again." }],
          hint: "The t distribution is derived for normal data with an estimated standard error.",
          solution: "<p>With t, coverage at \\(N=6\\) is about 95% for normal data, but only about 89% for exponential data. The t critical value accounts for estimating the standard error. It doesn’t account for skewed data.</p>" };
      } },
      { id: "pattern", label: "Explaining it in words", type: "written" }
    ]
  };

  /* ---------- OLS in matrix form (Problem 3) ---------- */
  var I = "(\\mathbf{X}^\\top\\mathbf{X})^{-1}";
  var ols = {
    id: "ols", title: "OLS in matrix form (optional)", blurb: "Put the classic derivations together, step by step.", fixed: true,
    questions: [
      { id: "derive", label: "Deriving the estimator", make: function () {
        return { type: "order", n: 5, prompt: "<p>Derive the \\(\\beta\\) that minimizes the sum of squared errors, \\(S(\\beta)\\).</p>", steps: [
          { html: "\\(S(\\beta) = (\\mathbf{Y}-\\mathbf{X}\\beta)^\\top(\\mathbf{Y}-\\mathbf{X}\\beta)\\)", why: "The objective" },
          { html: "\\(S(\\beta) = \\mathbf{Y}^\\top\\mathbf{Y} - 2\\beta^\\top\\mathbf{X}^\\top\\mathbf{Y} + \\beta^\\top\\mathbf{X}^\\top\\mathbf{X}\\beta\\)", why: "Multiply out" },
          { html: "\\(\\frac{\\partial S}{\\partial \\beta} = -2\\mathbf{X}^\\top\\mathbf{Y} + 2\\mathbf{X}^\\top\\mathbf{X}\\beta\\)", why: "Differentiate" },
          { html: "\\(\\mathbf{X}^\\top\\mathbf{X}\\hat\\beta = \\mathbf{X}^\\top\\mathbf{Y}\\)", why: "Set to zero and rearrange" },
          { html: "\\(\\hat\\beta = " + I + "\\mathbf{X}^\\top\\mathbf{Y}\\)", why: "Solve" },
          { html: "\\(\\hat\\beta = \\mathbf{X}^{-1}\\mathbf{Y}\\)", why: "Cancel \\(\\mathbf{X}^\\top\\) from both sides", msg: "\\(\\mathbf{X}\\) isn’t square, so it has no inverse." }],
          hint: "Write the objective, expand it, take the derivative, set it to zero, and solve.",
          solution: "<p>Setting the derivative to zero gives the normal equations, \\(\\mathbf{X}^\\top\\mathbf{X}\\hat\\beta = \\mathbf{X}^\\top\\mathbf{Y}\\). If \\(\\mathbf{X}^\\top\\mathbf{X}\\) is invertible,</p>\\[\\hat\\beta = " + I + "\\mathbf{X}^\\top\\mathbf{Y}\\]" };
      } },
      { id: "rcode", label: "Computing it in R", make: function () {
        return { type: "choice", prompt: "<p>In R, <code>X</code> is a 100 × 3 matrix whose first column is all ones, and <code>Y</code> is a vector of length 100. Which line computes \\(\\hat\\beta\\)?</p>", options: [
          { html: "<code>solve(t(X) %*% X) %*% t(X) %*% Y</code>", correct: true, tag: "right" },
          { html: "<code>solve(X) %*% Y</code>", tag: "inverted a non-square matrix", msg: "<code>solve</code> with one argument inverts a matrix, so it needs a square one." },
          { html: "<code>t(X) %*% X %*% t(X) %*% Y</code>", tag: "left out the inverse", msg: "Nothing here is inverted." },
          { html: "<code>solve(t(X) * X) * t(X) * Y</code>", tag: "elementwise multiplication", msg: "In R, <code>*</code> multiplies element by element." }],
          hint: "Translate \\(" + I + "\\mathbf{X}^\\top\\mathbf{Y}\\) piece by piece. <code>%*%</code> is matrix multiplication.",
          solution: "<p>Try it, and compare with <code>lm</code>:</p><pre>N &lt;- 100\nX &lt;- cbind(1, rnorm(N), runif(N))\nbeta &lt;- c(1, 2, 3)\nY &lt;- X %*% beta + rnorm(N)\nsolve(t(X) %*% X) %*% t(X) %*% Y\ncoef(lm(Y ~ X[, 2] + X[, 3]))</pre>" };
      } },
      { id: "unbiased", label: "Proof: OLS is unbiased", make: function () {
        return { type: "order", n: 5, prompt: "<p>Suppose \\(\\mathbf{Y} = \\mathbf{X}\\beta + \\epsilon\\), with \\(E[\\epsilon \\mid \\mathbf{X}] = 0\\). Show that \\(\\hat\\beta\\) is unbiased.</p>", steps: [
          { html: "\\(\\hat\\beta = " + I + "\\mathbf{X}^\\top\\mathbf{Y}\\)", why: "The OLS estimator" },
          { html: "\\(\\hat\\beta = " + I + "\\mathbf{X}^\\top(\\mathbf{X}\\beta + \\epsilon)\\)", why: "Substitute the model for \\(\\mathbf{Y}\\)" },
          { html: "\\(\\hat\\beta = \\beta + " + I + "\\mathbf{X}^\\top\\epsilon\\)", why: "Multiply out and cancel" },
          { html: "\\(E[\\hat\\beta \\mid \\mathbf{X}] = \\beta + " + I + "\\mathbf{X}^\\top E[\\epsilon \\mid \\mathbf{X}]\\)", why: "Take expectations given \\(\\mathbf{X}\\)" },
          { html: "\\(E[\\hat\\beta \\mid \\mathbf{X}] = \\beta\\)", why: "Use the assumption about the errors" },
          { html: "\\(\\hat\\beta = \\beta + " + I + "\\mathbf{X}^\\top\\hat\\epsilon = \\beta\\)", why: "Because \\(\\mathbf{X}^\\top\\hat\\epsilon = 0\\)", msg: "That swaps the residuals \\(\\hat\\epsilon\\) for the errors \\(\\epsilon\\). If it were right, \\(\\hat\\beta\\) would equal \\(\\beta\\) in every sample." }],
          hint: "Replace \\(\\mathbf{Y}\\) with \\(\\mathbf{X}\\beta+\\epsilon\\), and simplify before taking any expectations.",
          solution: "\\[\\hat\\beta = \\beta + " + I + "\\mathbf{X}^\\top\\epsilon\\]<p>Given \\(\\mathbf{X}\\), only \\(\\epsilon\\) is random, and its conditional mean is zero, so \\(E[\\hat\\beta \\mid \\mathbf{X}]=\\beta\\). Averaging over \\(\\mathbf{X}\\) gives \\(E[\\hat\\beta]=\\beta\\).</p>" };
      } },
      { id: "sphere", label: "What the error matrix says", make: function () {
        return { type: "choice", prompt: "<p>What does the assumption \\(E[\\epsilon\\epsilon^\\top \\mid \\mathbf{X}] = \\sigma^2 I_N\\) say about the errors? Take \\(E[\\epsilon \\mid \\mathbf{X}]=0\\) as given.</p>", options: [
          { html: "They all have the same variance, and they’re uncorrelated with each other.", correct: true, tag: "right" },
          { html: "They’re normally distributed.", tag: "thinks it means normality", msg: "It restricts variances and covariances, not the shape of the distribution." },
          { html: "They’re uncorrelated with \\(\\mathbf{X}\\).", tag: "confused with exogeneity", msg: "That follows from \\(E[\\epsilon \\mid \\mathbf{X}]=0\\), which is a separate assumption." },
          { html: "They’re uncorrelated with each other, but their variances can differ.", tag: "missed equal variances", msg: "Look at the diagonal. Every entry is the same \\(\\sigma^2\\)." }],
          hint: "Entry \\((i,j)\\) of the matrix is \\(E[\\epsilon_i\\epsilon_j \\mid \\mathbf{X}]\\). What’s on the diagonal, and what’s off it?",
          solution: "<p>It’s the variance-covariance matrix of the errors. The diagonal says each error has variance \\(\\sigma^2\\) (homoskedasticity). The zeros elsewhere say that one unit’s error is uncorrelated with another’s, which clustered or time-series data often violate.</p>" };
      } },
      { id: "variance", label: "Deriving the variance", make: function () {
        return { type: "order", n: 5, prompt: "<p>Now derive \\(\\operatorname{Var}(\\hat\\beta \\mid \\mathbf{X})\\), assuming \\(E[\\epsilon\\epsilon^\\top \\mid \\mathbf{X}] = \\sigma^2 I_N\\).</p>", steps: [
          { html: "\\(\\operatorname{Var}(\\hat\\beta \\mid \\mathbf{X}) = \\operatorname{Var}\\big(\\beta + " + I + "\\mathbf{X}^\\top\\epsilon \\mid \\mathbf{X}\\big)\\)", why: "Write \\(\\hat\\beta\\) in terms of the errors" },
          { html: "\\(= " + I + "\\mathbf{X}^\\top \\operatorname{Var}(\\epsilon \\mid \\mathbf{X})\\, \\mathbf{X}" + I + "\\)", why: "\\(\\beta\\) is constant, and \\(\\operatorname{Var}(\\mathbf{A}\\epsilon) = \\mathbf{A}\\operatorname{Var}(\\epsilon)\\mathbf{A}^\\top\\)" },
          { html: "\\(= " + I + "\\mathbf{X}^\\top (\\sigma^2 I_N)\\, \\mathbf{X}" + I + "\\)", why: "Use the assumption about the errors" },
          { html: "\\(= \\sigma^2 " + I + "\\mathbf{X}^\\top\\mathbf{X}" + I + "\\)", why: "Move the scalar out front" },
          { html: "\\(= \\sigma^2 " + I + "\\)", why: "Cancel" },
          { html: "\\(= \\sigma^2 \\mathbf{X}^\\top\\mathbf{X}\\)", why: "Cancel", msg: "Check the cancellation: \\(" + I + "\\mathbf{X}^\\top\\mathbf{X}" + I + "\\) leaves one inverse." }],
          hint: "Start from \\(\\hat\\beta = \\beta + " + I + "\\mathbf{X}^\\top\\epsilon\\) and use the rule \\(\\operatorname{Var}(\\mathbf{A}\\epsilon) = \\mathbf{A}\\operatorname{Var}(\\epsilon)\\mathbf{A}^\\top\\).",
          solution: "<p>In practice \\(\\sigma^2\\) is unknown, so we estimate it from the residuals.</p>" };
      } },
      { id: "hetero", label: "When error variances differ", make: function () {
        return { type: "choice", prompt: "<p>Suppose \\(E[\\epsilon \\mid \\mathbf{X}]=0\\) holds, but the error variances differ across units. What goes wrong?</p>", options: [
          { html: "\\(\\hat\\beta\\) is still unbiased, but \\(\\sigma^2" + I + "\\) is the wrong variance.", correct: true, tag: "right" },
          { html: "\\(\\hat\\beta\\) is biased.", tag: "thinks heteroskedasticity causes bias", msg: "Go back to the unbiasedness proof. Did it use the error variances anywhere?" },
          { html: "Nothing, as long as the sample is large.", tag: "thinks large N fixes it", msg: "A large sample doesn’t make this variance formula right." },
          { html: "OLS can’t be computed.", tag: "confused with collinearity", msg: "Computing \\(\\hat\\beta\\) only needs \\(\\mathbf{X}^\\top\\mathbf{X}\\) to be invertible." }],
          hint: "Which of the two proofs used the assumption about \\(\\sigma^2 I_N\\)?",
          solution: "<p>Unbiasedness used only \\(E[\\epsilon \\mid \\mathbf{X}]=0\\). The variance derivation used \\(\\sigma^2 I_N\\) in its third step. Without it you stop one step earlier, with the “sandwich” form that robust standard errors estimate.</p>" };
      } }
    ]
  };
  Practice.add({ id: "background", title: "Background statistics", intro: "A check on the probability and statistics this course builds on.", parts: [bayes, ev, truefalse, cover, ols] });
})();
