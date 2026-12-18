import {
  calculateSpend,
  fetchRates,
  expensesCsv,
} from "../../../services/tripBudget";
import React, { useState, useEffect, useCallback } from "react";
import { expensesApi } from "../../../services/api/expensesApi";
import { getErrorMessage } from "../../../services/api/client";
import Button from "../../../components/Button";
import FormField from "../../../components/FormField";
import Modal from "../../../components/Modal";
import Badge from "../../../components/Badge";
import LoadingState from "../../../components/LoadingState";
import EmptyState from "../../../components/EmptyState";
import {
  Download,
  Pencil,
  DollarSign,
  Plus,
  Trash2,
  PieChart,
} from "lucide-react";

export const TripBudgetTab = ({ trip }) => {
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState([]);
  const [exchange, setExchange] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({});
  function openExpense(expense) {
    setFormError("");
    setEditingId(expense?._id ?? null);
    setFormData({
      amount: expense?.amount ?? "",
      currency: expense?.currency || "INR",
      category: expense?.category || "Food",
      description: expense?.description || "",
      date: (expense?.date || trip.startDate)?.slice(0, 10) || "",
    });
    setIsExpenseModalOpen(true);
  }
  function exportExpenses() {
    const url = URL.createObjectURL(
      new Blob([expensesCsv(expenses)], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "expenses-" + trip._id + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const categories = [
    "Accommodation",
    "Transportation",
    "Food",
    "Activities",
    "Shopping",
    "Other",
  ];

  const fetchExpensesData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [expRes, sumRes] = await Promise.all([
        expensesApi.getByTrip(trip._id, { page: 1, limit: 100 }),
        expensesApi.getSummary(trip._id),
      ]);
      const all = [...(expRes.data?.data || expRes.data || [])];
      for (let page = 2; page <= expRes.data.pagination?.totalPages; page++) {
        const result = await expensesApi.getByTrip(trip._id, {
          page,
          limit: 100,
        });
        all.push(...result.data.data);
      }
      setExpenses(all);
      if (sumRes.data.some((item) => item.currency && item.currency !== "INR"))
        setExchange(
          await fetchRates("INR", AbortSignal.timeout(7500)).catch(() => null),
        );
      else setExchange(null);
      setSummary(sumRes.data || []);
    } catch (err) {
      console.error("Failed to load expenses:", err);
      setError("Unable to load budget records for this journey.");
    } finally {
      setLoading(false);
    }
  }, [trip._id]);

  useEffect(() => {
    if (trip._id) fetchExpensesData();
  }, [trip._id, fetchExpensesData]);

  const handleSaveExpense = async (e) => {
    e.preventDefault();
    setFormError("");

    const parsedAmount = parseFloat(formData.amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setFormError("Amount must be a positive number.");
      return;
    }

    setFormLoading(true);
    try {
      const data = {
        amount: parsedAmount,
        currency: formData.currency,
        category: formData.category,
        description: formData.description.trim(),
        date: formData.date,
      };
      if (editingId) await expensesApi.update(editingId, data);
      else await expensesApi.create({ ...data, trip: trip._id });
      setIsExpenseModalOpen(false);
      await fetchExpensesData();
    } catch (err) {
      setFormError(getErrorMessage(err, "Failed to record expense."));
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteExpense = async (id) => {
    if (!window.confirm("Delete this expense?")) return;
    try {
      await expensesApi.delete(id);
      await fetchExpensesData();
    } catch (err) {
      setError(getErrorMessage(err, "Could not remove this expense."));
    }
  };

  // Calculate totals
  const { totalSpent, missing } = calculateSpend(summary, exchange?.rates);
  const plannedBudget = Number(trip.budget) || 0;
  const budgetRemaining = Math.round((plannedBudget - totalSpent) * 100) / 100;
  const percentUsed =
    plannedBudget > 0 ? Math.round((totalSpent / plannedBudget) * 100) : 0;

  if (error)
    return (
      <div role="alert" className="py-8 text-center">
        <p className="mb-4">{error}</p>
        <Button onClick={fetchExpensesData}>Try again</Button>
      </div>
    );
  return (
    <div className="space-y-10">
      {missing.length > 0 && (
        <p role="alert" className="text-sm text-error">
          Rates unavailable for {missing.join(", ")}. Totals exclude these
          expenses.{" "}
          <button className="underline" onClick={fetchExpensesData}>
            Retry
          </button>
        </p>
      )}
      {exchange && (
        <p className="text-sm text-on-surface-variant">
          Totals are estimated in INR with Frankfurter rates from{" "}
          {exchange.date}. Individual expenses keep their original currency.
        </p>
      )}
      {/* Budget Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-[#FFFFFF] p-6 border border-[#E5E2E1] rounded shadow-xs">
          <span className="text-xs font-semibold uppercase text-[#877369]">
            Planned Budget
          </span>
          <p className="font-serif text-2xl font-bold text-[#1C1B1B] mt-1">
            ₹{plannedBudget.toLocaleString("en-IN")}
          </p>
          <p className="text-[11px] text-[#54433A] mt-1">INR</p>
        </div>

        <div className="bg-[#FFFFFF] p-6 border border-[#E5E2E1] rounded shadow-xs">
          <span className="text-xs font-semibold uppercase text-[#6C2F00]">
            Total spent
          </span>
          <p className="font-serif text-2xl font-bold text-[#6C2F00] mt-1">
            ₹{totalSpent.toLocaleString("en-IN")}
          </p>
          <div className="w-full bg-[#F0EDED] h-1.5 rounded-full mt-2 overflow-hidden">
            <div
              className={`h-full ${
                percentUsed > 100 ? "bg-[#BA1A1A]" : "bg-[#6C2F00]"
              }`}
              style={{ width: `${Math.min(100, percentUsed)}%` }}
            />
          </div>
          <p className="text-[11px] text-[#54433A] mt-1.5">
            {plannedBudget > 0
              ? percentUsed + "% of budget used"
              : "No budget set"}
          </p>
        </div>

        <div className="bg-[#FFFFFF] p-6 border border-[#E5E2E1] rounded shadow-xs">
          <span className="text-xs font-semibold uppercase text-[#877369]">
            Remaining budget
          </span>
          <p
            className={`font-serif text-2xl font-bold mt-1 ${
              budgetRemaining < 0 ? "text-[#BA1A1A]" : "text-[#2E4632]"
            }`}
          >
            {plannedBudget
              ? "₹" + budgetRemaining.toLocaleString("en-IN")
              : "—"}
          </p>
          <p className="text-[11px] text-[#54433A] mt-1">
            {!plannedBudget
              ? "Set a budget in Edit"
              : budgetRemaining < 0
                ? "Exceeded target budget"
                : "Within budget"}
          </p>
        </div>
      </div>

      {/* Category Breakdown */}
      {summary.length > 0 && (
        <div className="bg-[#FFFFFF] p-6 sm:p-8 border border-[#E5E2E1] rounded shadow-xs space-y-6">
          <h4 className="font-serif text-xl font-bold text-[#1C1B1B] flex items-center">
            <PieChart className="w-5 h-5 mr-2 text-[#6C2F00]" />
            Expense Distribution by Category
          </h4>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {summary.map((item, idx) => (
              <div
                key={idx}
                className="p-3.5 bg-[#F6F3F2] rounded border border-[#E5E2E1] flex flex-col justify-between"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#877369] truncate">
                  {item.category}
                </span>
                <span className="font-serif text-lg font-bold text-[#1C1B1B] mt-1">
                  {item.currency || "INR"}{" "}
                  {(item.totalAmount || 0).toLocaleString("en-IN")}
                </span>
                <span className="text-[10px] text-[#54433A] mt-0.5">
                  {item.count} {item.count === 1 ? "entry" : "entries"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Logged Expenses Section */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E5E2E1]">
          <div>
            <h3 className="font-serif text-2xl font-bold text-[#1C1B1B]">
              Expense Log
            </h3>
            <p className="text-xs text-[#54433A]">
              Expenses recorded for this trip.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {!loading && expenses.length > 0 && (
              <Button variant="outline" size="sm" onClick={exportExpenses}>
                <Download size={16} className="mr-1.5" />
                Export CSV
              </Button>
            )}
            <Button
              variant="terracotta"
              size="sm"
              onClick={() => openExpense()}
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Record Expense
            </Button>
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading expenses..." />
        ) : expenses.length > 0 ? (
          <div className="bg-white border border-surface-container rounded-2xl overflow-hidden shadow-xs">
            <div className="divide-y divide-surface-container sm:hidden">
              {expenses.map((exp) => (
                <div className="flex items-center gap-3 p-4" key={exp._id}>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-on-surface-variant">
                      {exp.category} · {exp.date?.slice(0, 10)}
                    </p>
                    <p className="font-semibold my-1">
                      {exp.currency || "INR"}{" "}
                      {Number(exp.amount).toLocaleString("en-IN")}
                    </p>
                    <p className="text-sm wrap-anywhere">{exp.description}</p>
                  </div>
                  <button
                    type="button"
                    className="size-11 shrink-0 grid place-items-center text-primary"
                    aria-label="Edit expense"
                    onClick={() => openExpense(exp)}
                  >
                    <Pencil size={18} />
                  </button>
                  <button
                    className="size-11 shrink-0 grid place-items-center text-error"
                    onClick={() => handleDeleteExpense(exp._id)}
                    aria-label="Delete expense"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs font-sans">
                <thead className="bg-[#F6F3F2] border-b border-[#E5E2E1] text-[#877369] uppercase tracking-wider font-semibold">
                  <tr>
                    <th className="py-3.5 px-6">Date</th>
                    <th className="py-3.5 px-6">Category</th>
                    <th className="py-3.5 px-6">Description</th>
                    <th className="py-3.5 px-6 text-right">Amount</th>
                    <th className="py-3.5 px-6 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EDED]">
                  {expenses.map((exp) => (
                    <tr
                      key={exp._id}
                      className="hover:bg-[#FCF9F8] transition-colors"
                    >
                      <td className="py-4 px-6 font-medium text-[#1C1B1B] whitespace-nowrap">
                        {exp.date
                          ? new Date(exp.date).toLocaleDateString("en-IN", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })
                          : "—"}
                      </td>
                      <td className="py-4 px-6">
                        <Badge variant="terracotta" size="xs">
                          {exp.category}
                        </Badge>
                      </td>
                      <td className="py-4 px-6 text-[#54433A] max-w-xs truncate">
                        {exp.description || "—"}
                      </td>
                      <td className="py-4 px-6 text-right font-serif font-bold text-[#1C1B1B] whitespace-nowrap text-sm">
                        {exp.currency || "INR"}{" "}
                        {Number(exp.amount).toLocaleString("en-IN")}
                      </td>
                      <td className="py-4 px-6 text-center whitespace-nowrap">
                        <button
                          type="button"
                          className="text-primary p-2"
                          onClick={() => openExpense(exp)}
                          title="Edit expense"
                          aria-label="Edit expense"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteExpense(exp._id)}
                          className="text-[#877369] hover:text-[#BA1A1A] transition-colors p-1"
                          title="Delete entry"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <EmptyState
            icon={DollarSign}
            title="No Expenses Logged"
            description="Keep control of your travel budget by recording hotel stays, meals, souvenirs, and transit tickets."
            actionLabel="Record First Expense"
            onAction={() => openExpense()}
          />
        )}
      </div>

      {/* Record Expense Modal */}
      {isExpenseModalOpen && (
        <Modal
          isOpen={isExpenseModalOpen}
          onClose={() => setIsExpenseModalOpen(false)}
          title={editingId ? "Edit expense" : "Record expense"}
          subtitle={`Trip to ${trip.destination}`}
        >
          {formError && (
            <div className="mb-4 p-3 bg-[#FFDAD6]/50 text-xs text-[#BA1A1A] rounded">
              {formError}
            </div>
          )}

          <form onSubmit={handleSaveExpense} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label="Amount"
                name="amount"
                type="number"
                step="0.01"
                min="0.01"
                value={formData.amount}
                onChange={(e) =>
                  setFormData({ ...formData, amount: e.target.value })
                }
                placeholder="e.g. 1500"
                required
              />

              <div className="flex flex-col">
                <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#54433A] mb-1.5">
                  Currency
                </label>
                <select
                  value={formData.currency}
                  onChange={(e) =>
                    setFormData({ ...formData, currency: e.target.value })
                  }
                  className="py-2.5 px-2 bg-transparent border-b border-[#DAC2B6] text-xs font-semibold uppercase text-[#1C1B1B] focus:outline-none focus:border-[#6C2F00]"
                >
                  {!["INR", "USD", "EUR", "GBP"].includes(
                    formData.currency,
                  ) && (
                    <option value={formData.currency}>
                      {formData.currency}
                    </option>
                  )}
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col">
                <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#54433A] mb-1.5">
                  Category *
                </label>
                <select
                  value={formData.category}
                  onChange={(e) =>
                    setFormData({ ...formData, category: e.target.value })
                  }
                  className="py-2.5 px-2 bg-transparent border-b border-[#DAC2B6] text-xs font-semibold text-[#1C1B1B] focus:outline-none focus:border-[#6C2F00]"
                  required
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <FormField
                label="Date of Expense"
                name="date"
                type="date"
                min={trip.startDate ? trip.startDate.split("T")[0] : undefined}
                max={trip.endDate ? trip.endDate.split("T")[0] : undefined}
                value={formData.date}
                onChange={(e) =>
                  setFormData({ ...formData, date: e.target.value })
                }
                helperText="Must be between trip departure and return dates"
                required
              />
            </div>

            <FormField
              label="Description / Purpose"
              name="description"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder="e.g. Traditional Rajasthani dinner at Ambrai"
            />

            <div className="pt-4 border-t border-[#E5E2E1] flex justify-end space-x-3">
              <Button
                variant="outline"
                size="md"
                onClick={() => setIsExpenseModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="terracotta"
                size="md"
                loading={formLoading}
              >
                Save Expense
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default TripBudgetTab;
