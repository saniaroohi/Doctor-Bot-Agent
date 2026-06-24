import { useState, useEffect } from "react";
import { CheckCircle2, Circle, Plus, Trash2, Pill, Droplets, Dumbbell, Apple, Moon, Wind, Heart, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type TaskCategory = "medication" | "water" | "exercise" | "nutrition" | "wellness" | "custom";

interface CarePlanTask {
  id: string;
  label: string;
  detail?: string;
  category: TaskCategory;
  checked: boolean;
  isDefault: boolean;
}

const DEFAULT_TASKS: CarePlanTask[] = [
  { id: "exercise-1", label: "Exercise", detail: "30 minutes of light walk or workout", category: "exercise", checked: false, isDefault: true },
  { id: "wellness-1", label: "Sleep 8 hours", detail: "Lights off by 10 PM, wake by 6 AM", category: "wellness", checked: false, isDefault: true },
  { id: "water-1", label: "Drink 8 glasses of water", detail: "~2 litres throughout the day", category: "water", checked: false, isDefault: true },
  { id: "wellness-2", label: "Check BP / Sugar", detail: "Log readings in Health Tracker", category: "wellness", checked: false, isDefault: true },
];

const CATEGORY_META: Record<TaskCategory, { icon: typeof Pill; color: string; bg: string }> = {
  medication: { icon: Pill, color: "text-rose-400", bg: "bg-rose-500/10 border-rose-500/20" },
  water: { icon: Droplets, color: "text-sky-400", bg: "bg-sky-500/10 border-sky-500/20" },
  exercise: { icon: Dumbbell, color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20" },
  nutrition: { icon: Apple, color: "text-green-400", bg: "bg-green-500/10 border-green-500/20" },
  wellness: { icon: Heart, color: "text-purple-400", bg: "bg-purple-500/10 border-purple-500/20" },
  custom: { icon: Wind, color: "text-primary", bg: "bg-primary/10 border-primary/20" },
};

const STORAGE_KEY = "doctorbot_care_plan";
const STORAGE_DATE_KEY = "doctorbot_care_plan_date";

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function loadTasks(): CarePlanTask[] {
  try {
    const savedDate = localStorage.getItem(STORAGE_DATE_KEY);
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return DEFAULT_TASKS;
    const parsed: CarePlanTask[] = JSON.parse(saved);
    if (savedDate !== getTodayKey()) {
      // New day — reset checks but keep custom tasks
      const reset = parsed.map(t => ({ ...t, checked: false }));
      localStorage.setItem(STORAGE_DATE_KEY, getTodayKey());
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reset));
      return reset;
    }
    return parsed;
  } catch {
    return DEFAULT_TASKS;
  }
}

function saveTasks(tasks: CarePlanTask[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  localStorage.setItem(STORAGE_DATE_KEY, getTodayKey());
}

export default function CarePlan() {
  const [tasks, setTasks] = useState<CarePlanTask[]>(loadTasks);
  const [showAdd, setShowAdd] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newDetail, setNewDetail] = useState("");
  const [newCategory, setNewCategory] = useState<TaskCategory>("custom");
  const { toast } = useToast();

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  const toggle = (id: string) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, checked: !t.checked } : t));
  };

  const deleteTask = (id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  };

  const addTask = () => {
    if (!newLabel.trim()) return;
    const task: CarePlanTask = {
      id: `custom-${Date.now()}`,
      label: newLabel.trim(),
      detail: newDetail.trim() || undefined,
      category: newCategory,
      checked: false,
      isDefault: false,
    };
    setTasks(prev => [...prev, task]);
    setNewLabel("");
    setNewDetail("");
    setNewCategory("custom");
    setShowAdd(false);
    toast({ title: "Task added to your care plan" });
  };

  const resetAll = () => {
    setTasks(prev => prev.map(t => ({ ...t, checked: false })));
    toast({ title: "Daily checklist reset" });
  };

  const completed = tasks.filter(t => t.checked).length;
  const total = tasks.length;
  const pct = total ? Math.round((completed / total) * 100) : 0;

  const grouped = (Object.keys(CATEGORY_META) as TaskCategory[]).reduce<Record<TaskCategory, CarePlanTask[]>>(
    (acc, cat) => { acc[cat] = tasks.filter(t => t.category === cat); return acc; },
    { medication: [], water: [], exercise: [], nutrition: [], wellness: [], custom: [] }
  );

  const CATEGORY_LABELS: Record<TaskCategory, string> = {
    medication: "Medications",
    water: "Hydration",
    exercise: "Exercise",
    nutrition: "Nutrition",
    wellness: "Wellness",
    custom: "Custom Tasks",
  };

  return (
    <div className="animate-in fade-in duration-500 w-full pb-10">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 px-1">
        <div>
          <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
            My Care Plan
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Daily health checklist — {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
        </div>
        <button
          onClick={resetAll}
          className="text-xs px-3 py-1.5 rounded-full border border-border hover:bg-white/5 text-muted-foreground transition-colors"
        >
          Reset day
        </button>
      </div>

      {/* Progress bar */}
      <div className="glass-panel rounded-2xl p-5 mb-6 border border-white/10">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-foreground">{completed} of {total} tasks completed</span>
          <span className="text-sm font-bold text-primary">{pct}%</span>
        </div>
        <div className="h-2.5 bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
        {pct === 100 && (
          <p className="text-xs text-green-400 mt-2 font-medium">Great job! You completed all tasks today.</p>
        )}
      </div>

      {/* Task groups */}
      {(Object.keys(CATEGORY_META) as TaskCategory[]).map(cat => {
        const group = grouped[cat];
        if (group.length === 0) return null;
        const meta = CATEGORY_META[cat];
        const Icon = meta.icon;
        return (
          <div key={cat} className="mb-5">
            <div className="flex items-center gap-2 mb-2 px-1">
              <Icon className={`w-4 h-4 ${meta.color}`} />
              <span className={`text-xs font-semibold uppercase tracking-wider ${meta.color}`}>{CATEGORY_LABELS[cat]}</span>
            </div>
            <div className="space-y-2">
              {group.map(task => (
                <div
                  key={task.id}
                  className={`glass-panel rounded-xl border p-4 flex items-center gap-3 transition-all ${task.checked ? "opacity-60" : ""} ${meta.bg}`}
                >
                  <button
                    onClick={() => toggle(task.id)}
                    className="flex-shrink-0 transition-transform hover:scale-110"
                    aria-label={task.checked ? "Uncheck" : "Check"}
                  >
                    {task.checked
                      ? <CheckCircle2 className={`w-5 h-5 ${meta.color}`} />
                      : <Circle className="w-5 h-5 text-muted-foreground" />
                    }
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium leading-snug ${task.checked ? "line-through text-muted-foreground" : "text-foreground"}`}>
                      {task.label}
                    </p>
                    {task.detail && (
                      <p className="text-xs text-muted-foreground mt-0.5">{task.detail}</p>
                    )}
                  </div>
                  {!task.isDefault && (
                    <button
                      onClick={() => deleteTask(task.id)}
                      className="flex-shrink-0 p-1 rounded-lg hover:bg-white/10 text-muted-foreground hover:text-destructive transition-colors"
                      aria-label="Delete task"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {/* Add Task Panel */}
      {showAdd ? (
        <div className="glass-panel rounded-2xl border border-primary/20 p-5 mt-4">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-semibold text-foreground">Add new task</span>
            <button onClick={() => setShowAdd(false)} className="p-1 rounded-lg hover:bg-white/10 text-muted-foreground transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-3">
            <input
              autoFocus
              type="text"
              placeholder="Task name (e.g. Take Vitamin D)"
              value={newLabel}
              onChange={e => setNewLabel(e.target.value)}
              onKeyDown={e => e.key === "Enter" && addTask()}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <input
              type="text"
              placeholder="Detail / dosage (optional, e.g. 1000mg with food)"
              value={newDetail}
              onChange={e => setNewDetail(e.target.value)}
              onKeyDown={e => e.key === "Enter" && addTask()}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <div className="flex gap-2 flex-wrap">
              {(Object.keys(CATEGORY_META) as TaskCategory[]).map(cat => (
                <button
                  key={cat}
                  onClick={() => setNewCategory(cat)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors capitalize ${newCategory === cat ? "bg-primary/20 border-primary/40 text-primary" : "border-white/10 text-muted-foreground hover:bg-white/5"}`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
            <button
              onClick={addTask}
              disabled={!newLabel.trim()}
              className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Add Task
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowAdd(true)}
          className="mt-4 w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl border-2 border-dashed border-white/15 hover:border-primary/40 hover:bg-primary/5 text-muted-foreground hover:text-primary transition-all text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Add custom task
        </button>
      )}
    </div>
  );
}
