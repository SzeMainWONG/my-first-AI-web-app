import React, { useState, useEffect, FormEvent } from "react";
import { 
  Scale, 
  Plus, 
  Trash2, 
  RotateCcw, 
  Check, 
  AlertCircle, 
  Lightbulb, 
  Sparkles,
  HelpCircle,
  TrendingUp,
  Briefcase,
  ChevronRight
} from "lucide-react";
import { Criterion, DecisionState } from "./types";
import { workedExample } from "./initialData";

const STORAGE_KEY = "this_or_that_decision_state";

export default function App() {
  const [state, setState] = useState<DecisionState>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object") {
          return parsed as DecisionState;
        }
      } catch (e) {
        console.error("Failed to parse saved state, loading default", e);
      }
    }
    return workedExample;
  });

  const [newCriterionName, setNewCriterionName] = useState("");
  const [isLoadingSuggestion, setIsLoadingSuggestion] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const handleSuggestCriterion = async () => {
    setIsLoadingSuggestion(true);
    setAiError(null);
    try {
      const response = await fetch("/api/suggest-criterion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision: state.decision,
          optionA: state.optionA,
          optionB: state.optionB,
          criteria: state.criteria,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to get suggestion from Gemini.");
      }

      if (data.suggestion) {
        const newCriterion: Criterion = {
          id: `criterion-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          name: data.suggestion,
          weight: 3,
          scoreA: 3,
          scoreB: 3,
        };

        setState((prev) => ({
          ...prev,
          criteria: [...prev.criteria, newCriterion],
        }));
      }
    } catch (err: any) {
      console.error(err);
      setAiError(err.message || "An unexpected error occurred. Please try again.");
    } finally {
      setIsLoadingSuggestion(false);
    }
  };

  // Save changes to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  // Derived option names
  const optAName = state.optionA.trim() || "Option A";
  const optBName = state.optionB.trim() || "Option B";

  // Calculate scores
  const totalA = state.criteria.reduce((sum, item) => sum + item.weight * item.scoreA, 0);
  const totalB = state.criteria.reduce((sum, item) => sum + item.weight * item.scoreB, 0);
  const maxTotal = Math.max(totalA, totalB);

  // Width calculations for the bars
  const widthA = maxTotal > 0 ? (totalA / maxTotal) * 100 : 0;
  const widthB = maxTotal > 0 ? (totalB / maxTotal) * 100 : 0;

  // Percentage difference
  const diff = Math.abs(totalA - totalB);
  const diffPercent = maxTotal > 0 ? (diff / maxTotal) * 100 : 0;

  // Leader logic
  const currentLeader = totalA >= totalB ? optAName : optBName;
  const isTied = totalA === totalB;

  const handleStartFresh = () => {
    const confirmed = window.confirm(
      "Are you sure you want to start fresh? This will clear your current decision, options, and criteria."
    );
    if (confirmed) {
      setState({
        decision: "",
        optionA: "",
        optionB: "",
        criteria: [],
        firstStepText: "",
        firstStepDone: false,
      });
      setNewCriterionName("");
    }
  };

  const handleLoadSample = () => {
    const confirmed = window.confirm(
      "Would you like to reset and load the worked example role comparison?"
    );
    if (confirmed) {
      setState(workedExample);
      setNewCriterionName("");
    }
  };

  const handleAddCriterion = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCriterionName.trim();
    if (!trimmed) return;

    const newCriterion: Criterion = {
      id: `criterion-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: trimmed,
      weight: 3,
      scoreA: 3,
      scoreB: 3,
    };

    setState((prev) => ({
      ...prev,
      criteria: [...prev.criteria, newCriterion],
    }));
    setNewCriterionName("");
  };

  const handleDeleteCriterion = (id: string) => {
    setState((prev) => ({
      ...prev,
      criteria: prev.criteria.filter((c) => c.id !== id),
    }));
  };

  const handleUpdateCriterion = (
    id: string,
    field: "weight" | "scoreA" | "scoreB",
    value: number
  ) => {
    setState((prev) => ({
      ...prev,
      criteria: prev.criteria.map((c) => (c.id === id ? { ...c, [field]: value } : c)),
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <div className="w-full max-w-7xl mx-auto flex flex-col flex-1 p-4 sm:p-6 lg:p-8 space-y-6" id="main-container">
        
        {/* Section 1: Header */}
        <header 
          id="app-header" 
          className="bg-white border border-slate-200 rounded-2xl px-6 py-4 sm:px-8 sm:py-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-sm flex-shrink-0"
        >
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <Scale className="w-5 h-5 text-indigo-600" />
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight font-display">
                This or That
              </h1>
            </div>
            <p className="text-sm text-slate-500">
              Weigh a decision that matters
            </p>
          </div>
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <button
              id="btn-load-sample"
              type="button"
              onClick={handleLoadSample}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-indigo-200 text-indigo-600 hover:bg-indigo-50 rounded-lg text-sm font-medium transition-colors cursor-pointer"
              title="Restore the worked example role comparison"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Worked Example
            </button>
            <button
              id="btn-start-fresh"
              type="button"
              onClick={handleStartFresh}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-lg text-sm font-medium transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Start Fresh
            </button>
          </div>
        </header>

        {/* Responsive layout with two columns on large screens */}
        <main className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 flex-1">
          
          {/* Left Side: Inputs and Results (col-span-5) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            
            {/* Section 2: My Decision */}
            <section 
              id="section-my-decision" 
              className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4"
            >
              <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">My Decision</h2>
              <div className="space-y-4">
                <div>
                  <label htmlFor="input-decision-name" className="block text-xs font-medium text-slate-500 mb-1">
                    What are you deciding?
                  </label>
                  <input
                    id="input-decision-name"
                    type="text"
                    value={state.decision}
                    onChange={(e) => setState((prev) => ({ ...prev, decision: e.target.value }))}
                    placeholder="e.g., Stay in my current role or take the new job offer?"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800"
                  />
                  {state.decision.trim() === "" && (
                    <p className="text-amber-600 text-xs mt-1.5 flex items-center gap-1 bg-amber-50/50 p-2 rounded-lg border border-amber-100/50">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Please write your decision text above to personalize your analysis.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="input-option-a" className="block text-xs font-medium text-slate-500 mb-1">
                      Option A Name
                    </label>
                    <input
                      id="input-option-a"
                      type="text"
                      value={state.optionA}
                      onChange={(e) => setState((prev) => ({ ...prev, optionA: e.target.value }))}
                      placeholder="Option A (e.g., Stay)"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="input-option-b" className="block text-xs font-medium text-slate-500 mb-1">
                      Option B Name
                    </label>
                    <input
                      id="input-option-b"
                      type="text"
                      value={state.optionB}
                      onChange={(e) => setState((prev) => ({ ...prev, optionB: e.target.value }))}
                      placeholder="Option B (e.g., Switch)"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-emerald-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Section 4: The Verdict */}
            <section 
              id="section-verdict" 
              className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col"
            >
              <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">The Verdict</h2>
              <div className="space-y-5">
                {/* Option A bar */}
                <div id="bar-container-option-a" className="space-y-1.5">
                  <div className="flex justify-between items-end text-sm font-medium text-slate-700">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                      {optAName}
                    </span>
                    <span className="font-mono text-slate-500 text-xs font-bold">
                      {totalA} {totalA === 1 ? "pt" : "pts"}
                    </span>
                  </div>
                  <div className="h-4 w-full bg-slate-100 rounded-full overflow-hidden relative">
                    <div
                      id="bar-option-a"
                      className="h-full bg-indigo-500 rounded-full shadow-inner transition-all duration-500 ease-out flex items-center justify-end pr-2"
                      style={{ width: `${widthA}%` }}
                    >
                      {widthA >= 15 && (
                        <span className="text-[9px] font-bold text-white tracking-wider">
                          {Math.round(widthA)}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Option B bar */}
                <div id="bar-container-option-b" className="space-y-1.5">
                  <div className="flex justify-between items-end text-sm font-medium text-slate-700">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                      {optBName}
                    </span>
                    <span className="font-mono text-slate-500 text-xs font-bold">
                      {totalB} {totalB === 1 ? "pt" : "pts"}
                    </span>
                  </div>
                  <div className="h-4 w-full bg-slate-100 rounded-full overflow-hidden relative">
                    <div
                      id="bar-option-b"
                      className="h-full bg-emerald-500 rounded-full shadow-inner transition-all duration-500 ease-out flex items-center justify-end pr-2"
                      style={{ width: `${widthB}%` }}
                    >
                      {widthB >= 15 && (
                        <span className="text-[9px] font-bold text-white tracking-wider">
                          {Math.round(widthB)}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Verdict Banner */}
              <div id="verdict-banner-container" className="mt-4">
                {state.criteria.length < 3 ? (
                  <div 
                    id="verdict-banner-insufficient" 
                    className="flex items-center gap-2 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs font-semibold"
                  >
                    <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Add at least 3 criteria for a meaningful verdict</span>
                  </div>
                ) : (
                  <div id="verdict-banner-result">
                    {diffPercent > 10 ? (
                      <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-between gap-3">
                        <div className="space-y-0.5">
                          <p className="text-[9px] font-bold text-emerald-600 tracking-wider uppercase">
                            Decision Insight
                          </p>
                          <h3 className="text-sm font-bold text-emerald-900">
                            Leaning: <span className="font-extrabold text-emerald-700">{currentLeader}</span>
                          </h3>
                        </div>
                        <div className="bg-emerald-100 p-2 rounded-lg text-emerald-600 shrink-0">
                          <TrendingUp className="w-4 h-4" />
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
                        <div className="space-y-0.5">
                          <p className="text-[9px] font-bold text-slate-400 tracking-wider uppercase">
                            Close Margin ({Math.round(diffPercent)}% Diff)
                          </p>
                          <h3 className="text-xs sm:text-sm font-bold text-slate-700">
                            Too close to call — your gut gets the casting vote.
                          </h3>
                        </div>
                        <div className="bg-white p-2 rounded-lg text-amber-500 border border-slate-200 shrink-0">
                          <Lightbulb className="w-4 h-4" />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Section 5: First Step */}
            <section 
              id="section-first-step" 
              className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200"
            >
              <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">First Step</h2>
              <div className="flex items-start gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                <input
                  id="checkbox-first-step-done"
                  type="checkbox"
                  checked={state.firstStepDone}
                  onChange={(e) => setState((prev) => ({ ...prev, firstStepDone: e.target.checked }))}
                  className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer mt-0.5"
                />
                <div className="flex-1 space-y-0.5">
                  <label htmlFor="input-first-step" className="block text-xs text-slate-400">
                    If I choose <span className="text-indigo-600 font-bold">{currentLeader}</span>, my first step this week is...
                  </label>
                  <input
                    id="input-first-step"
                    type="text"
                    value={state.firstStepText}
                    onChange={(e) => setState((prev) => ({ ...prev, firstStepText: e.target.value }))}
                    placeholder="Formally accept the offer / discuss next steps..."
                    className={`w-full bg-transparent border-none p-0 text-sm focus:outline-none text-slate-800 placeholder:text-slate-400 font-medium ${
                      state.firstStepDone ? "line-through text-slate-400 italic" : ""
                    }`}
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Right Side: Criteria (col-span-7) */}
          <div className="lg:col-span-7 flex flex-col">
            
            {/* Section 3: What Matters to Me */}
            <section 
              id="section-criteria" 
              className="bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col h-full overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">What Matters to Me</h2>
                
                <form 
                  id="form-add-criterion" 
                  onSubmit={handleAddCriterion} 
                  className="flex gap-2 w-full sm:w-auto"
                >
                  <input
                    id="input-new-criterion"
                    type="text"
                    value={newCriterionName}
                    onChange={(e) => setNewCriterionName(e.target.value)}
                    placeholder="New criterion..."
                    className="px-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg w-full sm:w-48 focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none"
                  />
                  <button
                    id="btn-add-criterion"
                    type="submit"
                    disabled={!newCriterionName.trim()}
                    className="px-4 py-1.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-40 disabled:hover:bg-indigo-600 transition-colors cursor-pointer shrink-0 font-semibold"
                  >
                    Add
                  </button>
                </form>
              </div>

              {/* Suggestion Bar */}
              <div className="px-6 py-3 bg-indigo-50/50 border-b border-slate-100 flex flex-col gap-2">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 w-full">
                  <span className="text-xs text-indigo-700 flex items-center gap-1.5 font-medium">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600 animate-pulse" />
                    Stuck? Let Gemini suggest criteria you might have missed.
                  </span>
                  <button
                    id="btn-suggest-criterion"
                    type="button"
                    onClick={handleSuggestCriterion}
                    disabled={isLoadingSuggestion}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-white border border-indigo-200 text-indigo-600 hover:bg-indigo-50 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-xs font-semibold shadow-sm transition-colors cursor-pointer w-full sm:w-auto"
                  >
                    {isLoadingSuggestion ? (
                      <>
                        <span className="w-3 h-3 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></span>
                        Thinking...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        Suggest a criterion I might have missed
                      </>
                    )}
                  </button>
                </div>
                
                {aiError && (
                  <div className="text-xs text-rose-600 bg-rose-50 border border-rose-100 p-2.5 rounded-lg flex items-start justify-between gap-2 mt-1">
                    <span className="flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {aiError}
                    </span>
                    <button 
                      type="button"
                      onClick={() => setAiError(null)}
                      className="text-slate-400 hover:text-slate-600 font-bold px-1"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>

              <div className="flex-1 overflow-x-auto">
                {state.criteria.length === 0 ? (
                  <div 
                    id="criteria-empty-state" 
                    className="text-center py-12 px-6"
                  >
                    <HelpCircle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                    <p className="text-slate-500 text-sm font-medium max-w-sm mx-auto">
                      No criteria defined yet. Add something that matters to you (e.g., Salary, Growth, Flexibility) in the box above to start weighing options!
                    </p>
                  </div>
                ) : (
                  <table className="w-full text-left min-w-[500px]">
                    <thead className="bg-slate-50 text-[10px] uppercase text-slate-400 font-bold tracking-widest border-b border-slate-100">
                      <tr>
                        <th className="px-6 py-4">Criterion</th>
                        <th className="px-4 py-4 text-center">Weight</th>
                        <th className="px-4 py-4 text-center min-w-[90px]">{optAName}</th>
                        <th className="px-4 py-4 text-center min-w-[90px]">{optBName}</th>
                        <th className="px-6 py-4 w-12"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {state.criteria.map((item) => (
                        <tr 
                          key={item.id} 
                          id={`criterion-row-${item.id}`} 
                          className="text-sm hover:bg-slate-50/50 transition-colors"
                        >
                          <td className="px-6 py-3.5 font-medium text-slate-700">
                            {item.name}
                          </td>
                          <td className="px-4 py-3.5">
                            <select
                              id={`select-weight-${item.id}`}
                              value={item.weight}
                              onChange={(e) => handleUpdateCriterion(item.id, "weight", Number(e.target.value))}
                              className="mx-auto block bg-white border border-slate-200 rounded px-1.5 py-1 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                            >
                              <option value="1">1</option>
                              <option value="2">2</option>
                              <option value="3">3</option>
                              <option value="4">4</option>
                              <option value="5">5</option>
                            </select>
                          </td>
                          <td className="px-4 py-3.5">
                            <select
                              id={`select-scoreA-${item.id}`}
                              value={item.scoreA}
                              onChange={(e) => handleUpdateCriterion(item.id, "scoreA", Number(e.target.value))}
                              className="mx-auto block bg-indigo-50 border border-indigo-200 text-indigo-700 rounded px-1.5 py-1 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                            >
                              {[1, 2, 3, 4, 5].map((val) => (
                                <option key={val} value={val}>{val}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3.5">
                            <select
                              id={`select-scoreB-${item.id}`}
                              value={item.scoreB}
                              onChange={(e) => handleUpdateCriterion(item.id, "scoreB", Number(e.target.value))}
                              className="mx-auto block bg-emerald-50 border border-emerald-200 text-emerald-700 rounded px-1.5 py-1 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                            >
                              {[1, 2, 3, 4, 5].map((val) => (
                                <option key={val} value={val}>{val}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-6 py-3.5 text-right">
                            <button
                              id={`btn-delete-${item.id}`}
                              type="button"
                              onClick={() => handleDeleteCriterion(item.id)}
                              className="text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg p-1 transition-colors cursor-pointer block mx-auto"
                              title="Delete criterion"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
              
              <div className="p-6 bg-slate-50 border-t border-slate-100">
                <p className="text-xs text-slate-400 italic font-medium">Pro-tip: Higher weights amplify the impact of scores for that criterion.</p>
              </div>
            </section>

          </div>
        </main>
        
        {/* Informative Footer */}
        <footer className="text-center pt-4 pb-6 border-t border-slate-200/50 mt-6 shrink-0">
          <p className="text-xs text-slate-400 font-medium">
            This or That • Your decisions, quantified with structure. Data is kept locally in your browser.
          </p>
        </footer>

      </div>
    </div>
  );
}
