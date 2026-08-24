/**
 * Financial Analytics & Smart Insights Engine
 * Calculates Financial Health Score (0-100), category aggregates, and automated tips.
 */

class AnalyticsEngine {
    static computeHealthScore(transactions, budgets, totalSpent) {
        const totalBudget = Object.values(budgets).reduce((sum, val) => sum + Number(val), 0) || 1;
        
        // 1. Budget Ratio Score (40 pts)
        const spentRatio = totalSpent / totalBudget;
        let budgetScore = 40;
        if (spentRatio > 1.0) budgetScore = Math.max(0, 40 - (spentRatio - 1.0) * 80);
        else if (spentRatio > 0.8) budgetScore = 30;

        // 2. Category Diversity & Balanced Spending Score (30 pts)
        const categories = this.getCategoryBreakdown(transactions);
        let diversityScore = 30;
        if (categories.length > 0) {
            const maxCatShare = categories[0].amount / (totalSpent || 1);
            if (maxCatShare > 0.6) diversityScore = 15; // Over-concentrated in one category
        }

        // 3. Subscription Load Score (30 pts)
        const subs = StorageManager.getSubscriptions();
        const subTotal = subs.reduce((sum, s) => sum + s.amount, 0);
        const subRatio = subTotal / totalBudget;
        let subScore = 30;
        if (subRatio > 0.3) subScore = 15;

        const totalScore = Math.round(budgetScore + diversityScore + subScore);
        
        let ratingTitle = 'Optimal Management';
        let ratingDesc = 'Your finances are exceptionally balanced and well under budget caps.';

        if (totalScore < 60) {
            ratingTitle = 'Budget Warning Zone';
            ratingDesc = 'High expenditure relative to budgets. Review your discretionary purchases.';
        } else if (totalScore < 80) {
            ratingTitle = 'Moderate Management';
            ratingDesc = 'Spending is stable, but approaching category limits in a few areas.';
        }

        return { score: totalScore, ratingTitle, ratingDesc };
    }

    static getCategoryBreakdown(transactions) {
        const map = {};
        let total = 0;

        transactions.forEach(t => {
            const amt = Number(t.amount) || 0;
            map[t.category] = (map[t.category] || 0) + amt;
            total += amt;
        });

        const list = Object.keys(map).map(cat => ({
            name: cat,
            amount: map[cat],
            count: transactions.filter(t => t.category === cat).length,
            percentage: total > 0 ? Math.round((map[cat] / total) * 100) : 0
        }));

        list.sort((a, b) => b.amount - a.amount);
        return list;
    }

    static generateSmartInsights(transactions, budgets) {
        const insights = [];
        const breakdown = this.getCategoryBreakdown(transactions);
        const totalSpent = transactions.reduce((sum, t) => sum + Number(t.amount), 0);
        const totalBudget = Object.values(budgets).reduce((sum, v) => sum + Number(v), 0);
        const currency = StorageManager.getSettings().currency || 'USD';

        // Insight 1: Highest Spending Category Alert
        if (breakdown.length > 0) {
            const top = breakdown[0];
            const catBudget = budgets[top.name] || 0;
            if (catBudget > 0 && top.amount > catBudget) {
                insights.push({
                    type: 'warning',
                    icon: 'alert-triangle',
                    title: `${top.name} Budget Exceeded`,
                    text: `You have spent ${StorageManager.formatCurrency(top.amount, currency)} on ${top.name}, which exceeds your ${StorageManager.formatCurrency(catBudget, currency)} budget limit.`
                });
            } else {
                insights.push({
                    type: 'info',
                    icon: 'pie-chart',
                    title: `Top Spending: ${top.name}`,
                    text: `${top.name} accounts for ${top.percentage}% of your total expenditure across ${top.count} transactions.`
                });
            }
        }

        // Insight 2: Subscriptions Alert
        const subs = StorageManager.getSubscriptions();
        const upcomingSubs = subs.filter(s => {
            const due = new Date(s.dueDate);
            const now = new Date();
            const diffDays = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
            return diffDays >= 0 && diffDays <= 7;
        });

        if (upcomingSubs.length > 0) {
            insights.push({
                type: 'amber',
                icon: 'calendar-clock',
                title: `${upcomingSubs.length} Subscriptions Due Soon`,
                text: `${upcomingSubs.map(s => s.name).join(', ')} are scheduled for payment this week.`
            });
        }

        // Insight 3: Overall Budget Velocity
        if (totalSpent > totalBudget) {
            insights.push({
                type: 'danger',
                icon: 'trending-up',
                title: 'Overall Budget Limit Passed',
                text: `Total spent (${StorageManager.formatCurrency(totalSpent, currency)}) exceeds total budget limit (${StorageManager.formatCurrency(totalBudget, currency)}).`
            });
        } else {
            const remaining = totalBudget - totalSpent;
            insights.push({
                type: 'success',
                icon: 'check-circle-2',
                title: 'Budget Health Stable',
                text: `You have ${StorageManager.formatCurrency(remaining, currency)} remaining in your overall budget pool.`
            });
        }

        return insights;
    }
}
