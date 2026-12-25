<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\RationItem;
use App\Models\RationIssue;
use App\Models\UnRationItem;
use App\Models\UnRationIssue;
use App\Models\UnRationDelivery;
use Illuminate\Support\Facades\DB;

class RationReportController extends Controller
{
    /**
     * Get Daily, Weekly, or Monthly Report Data for SL Rations or UN Rations
     */
    public function getReportData(Request $request)
    {
        $source = $request->input('source', 'sl'); // 'sl' | 'un'
        $period = $request->input('period', 'daily'); // 'daily' | 'weekly' | 'monthly' | 'delivery'
        $category = $request->input('category', 'All');
        $search = trim((string) $request->input('search', ''));

        if ($source === 'un' && $period === 'delivery') {
            return response()->json($this->buildUnDeliveryReport($request, $category, $search));
        }

        // Determine date range based on period
        $dateRange = $this->resolveDateRange($source, $period, $request);
        $startDate = $dateRange['start_date'];
        $endDate = $dateRange['end_date'];

        if ($source === 'un') {
            return response()->json($this->buildUnRationsReport($period, $startDate, $endDate, $dateRange, $category, $search));
        } else {
            return response()->json($this->buildSlRationsReport($period, $startDate, $endDate, $dateRange, $category, $search));
        }
    }

    /**
     * Resolve default and custom date ranges
     */
    private function resolveDateRange(string $source, string $period, Request $request): array
    {
        // Find latest available issue date as intelligent default
        if ($source === 'un') {
            $latestDate = UnRationIssue::max('issued_date');
        } else {
            $latestDate = RationIssue::max('issued_date');
        }

        if (!$latestDate) {
            $latestDate = date('Y-m-d');
        } else {
            $latestDate = substr($latestDate, 0, 10);
        }

        if ($period === 'daily') {
            $date = $request->input('date', $latestDate);
            return [
                'period' => 'daily',
                'start_date' => $date,
                'end_date' => $date,
                'label' => date('l, d F Y', strtotime($date)),
                'date' => $date,
                'latest_available_date' => $latestDate
            ];
        }

        if ($period === 'weekly') {
            $endDate = $request->input('end_date');
            $startDate = $request->input('start_date');

            if (!$endDate) {
                $endDate = $latestDate;
            }
            if (!$startDate) {
                $startDate = date('Y-m-d', strtotime('-6 days', strtotime($endDate)));
            }

            // Ensure 7 continuous days
            $dates = [];
            $curTs = strtotime($startDate);
            $endTs = strtotime($endDate);
            while ($curTs <= $endTs) {
                $dates[] = [
                    'date' => date('Y-m-d', $curTs),
                    'formatted' => date('M d', $curTs),
                    'day' => date('D', $curTs),
                    'day_num' => date('d', $curTs),
                    'full_label' => date('D, M d', $curTs)
                ];
                $curTs = strtotime('+1 day', $curTs);
            }

            return [
                'period' => 'weekly',
                'start_date' => $startDate,
                'end_date' => $endDate,
                'label' => date('d M Y', strtotime($startDate)) . ' – ' . date('d M Y', strtotime($endDate)),
                'dates' => $dates,
                'latest_available_date' => $latestDate
            ];
        }

        // Monthly
        $month = $request->input('month');
        if (!$month) {
            $month = substr($latestDate, 0, 7); // e.g. '2026-11'
        }

        $startDate = $month . '-01';
        $endDate = date('Y-m-t', strtotime($startDate));

        return [
            'period' => 'monthly',
            'month' => $month,
            'start_date' => $startDate,
            'end_date' => $endDate,
            'label' => date('F Y', strtotime($startDate)),
            'latest_available_date' => $latestDate
        ];
    }

    /**
     * Build Sri Lanka Contingent Stock Report
     */
    private function buildSlRationsReport(string $period, string $startDate, string $endDate, array $dateRange, string $category, string $search): array
    {
        $query = RationIssue::with('item')
            ->whereDate('issued_date', '>=', $startDate)
            ->whereDate('issued_date', '<=', $endDate);

        if ($category !== 'All' && !empty($category)) {
            $query->whereHas('item', function ($q) use ($category) {
                $q->where('category', $category);
            });
        }

        if (!empty($search)) {
            $query->whereHas('item', function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('item_code', 'like', "%{$search}%")
                  ->orWhere('slrs_code', 'like', "%{$search}%");
            });
        }

        $issues = $query->orderBy('issued_date', 'desc')->orderBy('id', 'desc')->get();

        // Also get all items for catalog reference in weekly / monthly
        $allItems = RationItem::all()->sortBy(function ($it) {
            return $it->item_code ?? ('SLRS-' . sprintf('%03d', $it->id));
        });

        $categoriesList = ['All', 'Dry Rations', 'Fresh Rations', 'Spices', 'Mess Supplies'];

        return $this->formatReportPayload(
            'sl',
            'Sri Lanka Contingent Stock',
            '🇱🇰',
            $period,
            $dateRange,
            $issues,
            $allItems,
            $categoriesList,
            'item_code',
            $category,
            $search
        );
    }

    /**
     * Build UN Food Rations Report
     */
    private function buildUnRationsReport(string $period, string $startDate, string $endDate, array $dateRange, string $category, string $search): array
    {
        $query = UnRationIssue::with('item')
            ->whereDate('issued_date', '>=', $startDate)
            ->whereDate('issued_date', '<=', $endDate);

        if ($category !== 'All' && !empty($category)) {
            $query->whereHas('item', function ($q) use ($category) {
                $q->where('category', $category);
            });
        }

        if (!empty($search)) {
            $query->whereHas('item', function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('unrs_code', 'like', "%{$search}%")
                  ->orWhere('subs_unrs', 'like', "%{$search}%");
            });
        }

        $issues = $query->orderBy('issued_date', 'desc')->orderBy('id', 'desc')->get();

        $allItems = UnRationItem::all()->sortBy(function ($it) {
            return (int)$it->unrs_code ?: 99999;
        });

        $categoriesList = ['All', 'Ambient', 'Chilled', 'Frozen'];

        $payload = $this->formatReportPayload(
            'un',
            'UN Food Rations (PO 4500183660)',
            '🇺🇳',
            $period,
            $dateRange,
            $issues,
            $allItems,
            $categoriesList,
            'unrs_code',
            $category,
            $search
        );

        $payload['available_deliveries'] = $this->getAvailableUnDeliveriesSummary();

        return $payload;
    }

    /**
     * Summarize all received UN deliveries with exact delivery-date cycle windows
     */
    private function getAvailableUnDeliveriesSummary(): array
    {
        $deliveries = UnRationDelivery::where('status', 'Received')
            ->with('items')
            ->orderBy('delivery_date', 'asc')
            ->orderBy('id', 'asc')
            ->get();

        $latestIssueRaw = UnRationIssue::max('issued_date');
        $latestIssueDate = $latestIssueRaw ? date('Y-m-d', strtotime($latestIssueRaw)) : null;

        $count = $deliveries->count();
        $list = [];
        foreach ($deliveries as $idx => $del) {
            $startDate = $del->delivery_date ? date('Y-m-d', strtotime($del->delivery_date)) : date('Y-m-d');
            $nextStart = null;
            for ($j = $idx + 1; $j < $count; $j++) {
                $cand = $deliveries[$j]->delivery_date ? date('Y-m-d', strtotime($deliveries[$j]->delivery_date)) : $startDate;
                if ($cand > $startDate) {
                    $nextStart = $cand;
                    break;
                }
            }
            if ($nextStart !== null) {
                $endDate = date('Y-m-d', strtotime("$nextStart -1 day"));
            } else {
                $defaultEnd = date('Y-m-d', strtotime("$startDate +13 days"));
                $endDate = ($latestIssueDate && $latestIssueDate > $defaultEnd) ? $latestIssueDate : $defaultEnd;
            }

            $totalQty = 0.0;
            foreach ($del->items as $dItem) {
                $totalQty += (float) $dItem->qty_received;
            }

            $list[] = [
                'id' => $del->id,
                'delivery_note_no' => $del->delivery_note_no,
                'delivery_date' => $startDate,
                'end_date' => $endDate,
                'meal_period' => $del->meal_period,
                'items_count' => $del->items->count(),
                'total_received_qty' => round($totalQty, 2),
            ];
        }

        return $list;
    }

    /**
     * Parse requested delivery IDs (comma-separated, array, or single id)
     */
    private function parseRequestedDeliveryIds(Request $request): array
    {
        $raw = $request->input('delivery_ids', $request->input('delivery_id', []));
        if (is_string($raw)) {
            $raw = trim($raw) === '' ? [] : explode(',', $raw);
        } elseif (!is_array($raw)) {
            $raw = [$raw];
        }
        $ids = array_values(array_unique(array_filter(array_map('intval', $raw), fn($v) => $v > 0)));
        return $ids;
    }

    /**
     * Build chronological delivery-note cycles (filtered by selected delivery_ids if given)
     */
    private function buildUnDeliveryCycles(Request $request, $items): array
    {
        $deliveries = UnRationDelivery::where('status', 'Received')
            ->with('items')
            ->orderBy('delivery_date', 'asc')
            ->orderBy('id', 'asc')
            ->get();

        if ($deliveries->isEmpty()) {
            return [];
        }

        $allIssues = UnRationIssue::all();
        $latestIssueRaw = $allIssues->max('issued_date');
        $latestIssueDate = $latestIssueRaw ? date('Y-m-d', strtotime($latestIssueRaw)) : null;

        // Pre-index all deliveries & issues by date for exact B/F computation
        $delivByDate = [];
        foreach ($deliveries as $del) {
            $dDate = $del->delivery_date ? date('Y-m-d', strtotime($del->delivery_date)) : null;
            if (!$dDate) continue;
            foreach ($del->items as $dItem) {
                $iid = (int) $dItem->un_ration_item_id;
                $delivByDate[$dDate][$iid] = ($delivByDate[$dDate][$iid] ?? 0.0) + (float) $dItem->qty_received;
            }
        }
        $issuesByDate = [];
        foreach ($allIssues as $iss) {
            $iDate = date('Y-m-d', strtotime($iss->issued_date));
            $iid = (int) $iss->un_ration_item_id;
            $issuesByDate[$iDate][$iid] = ($issuesByDate[$iDate][$iid] ?? 0.0) + (float) $iss->quantity;
        }

        // Group deliveries by delivery_date so same-day notes (e.g. main + advance) merge into one cycle
        $groupedByDate = [];
        foreach ($deliveries as $del) {
            $dDate = $del->delivery_date ? date('Y-m-d', strtotime($del->delivery_date)) : '2026-11-14';
            $groupedByDate[$dDate][] = $del;
        }
        $dateKeys = array_keys($groupedByDate);
        sort($dateKeys);

        // Build full chronological cycle list
        $allCycles = [];
        $count = count($dateKeys);
        foreach ($dateKeys as $idx => $startDate) {
            $groupDels = $groupedByDate[$startDate];
            usort($groupDels, fn($a, $b) => $b->items->count() <=> $a->items->count());
            $mainDel = $groupDels[0];
            $subNotes = array_map(fn($d) => $d->delivery_note_no, array_slice($groupDels, 1));
            $combinedNoteNo = empty($subNotes)
                ? $mainDel->delivery_note_no
                : $mainDel->delivery_note_no . ' (+ ' . implode(', ', $subNotes) . ')';
            $groupIds = array_map(fn($d) => (int) $d->id, $groupDels);

            if ($idx < $count - 1) {
                $nextStart = $dateKeys[$idx + 1];
                $endDate = date('Y-m-d', strtotime("$nextStart -1 day"));
                if ($endDate < $startDate) {
                    $endDate = $startDate;
                }
            } else {
                $defaultEnd = date('Y-m-d', strtotime("$startDate +13 days"));
                $endDate = ($latestIssueDate && $latestIssueDate > $defaultEnd) ? $latestIssueDate : $defaultEnd;
            }

            $dates = [];
            $cur = strtotime($startDate);
            $endTs = strtotime($endDate);
            while ($cur <= $endTs) {
                $dates[] = date('Y.m.d', $cur);
                $cur = strtotime('+1 day', $cur);
            }

            $initMap = [];
            foreach ($groupDels as $gDel) {
                foreach ($gDel->items as $dItem) {
                    $iid = (string) $dItem->un_ration_item_id;
                    $initMap[$iid] = round(($initMap[$iid] ?? 0.0) + (float) $dItem->qty_received, 2);
                }
            }

            $bfMap = [];
            foreach ($items as $it) {
                $iid = (int) $it->id;
                $recBefore = 0.0;
                foreach ($delivByDate as $dDate => $dItems) {
                    if ($dDate < $startDate) {
                        $recBefore += $dItems[$iid] ?? 0.0;
                    }
                }
                $issBefore = 0.0;
                foreach ($issuesByDate as $iDate => $iItems) {
                    if ($iDate < $startDate) {
                        $issBefore += $iItems[$iid] ?? 0.0;
                    }
                }
                $bfMap[(string) $iid] = max(0.0, round($recBefore - $issBefore, 2));
            }

            $allCycles[] = [
                '_orig_idx' => $idx,
                '_group_ids' => $groupIds,
                'delivery_id' => $mainDel->id,
                'delivery_note_no' => $combinedNoteNo,
                'delivery_date' => $startDate,
                'end_date' => $endDate,
                'meal_period' => $mainDel->meal_period,
                'dates' => $dates,
                'bf_stocks' => (object) $bfMap,
                'initial_stocks' => (object) $initMap,
            ];
        }

        $selectedIds = $this->parseRequestedDeliveryIds($request);
        if (!empty($selectedIds)) {
            $filtered = array_values(array_filter(
                $allCycles,
                fn($c) => !empty(array_intersect($c['_group_ids'], $selectedIds))
            ));
        } else {
            $filtered = $allCycles;
        }

        // Link Closing Balance -> next B/F formula only when adjacent in chronological order
        $prevOrig = null;
        foreach ($filtered as &$cyc) {
            $cyc['link_prev_bf'] = ($prevOrig !== null && $cyc['_orig_idx'] === $prevOrig + 1);
            $prevOrig = $cyc['_orig_idx'];
            unset($cyc['_orig_idx'], $cyc['_group_ids']);
        }
        unset($cyc);

        return $filtered;
    }

    /**
     * Build JSON report payload for UN Food Rations filtered by selected delivery note(s)
     */
    private function buildUnDeliveryReport(Request $request, string $category, string $search): array
    {
        $itemQuery = UnRationItem::query();
        if ($category !== 'All' && !empty($category)) {
            $itemQuery->where('category', $category);
        }
        if (!empty($search)) {
            $itemQuery->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('unrs_code', 'like', "%{$search}%")
                  ->orWhere('subs_unrs', 'like', "%{$search}%");
            });
        }
        $filteredItems = $itemQuery->orderByRaw('CAST(unrs_code AS UNSIGNED) ASC, unrs_code ASC')->get();
        $allItemsUnfiltered = UnRationItem::orderByRaw('CAST(unrs_code AS UNSIGNED) ASC, unrs_code ASC')->get();

        $cycles = $this->buildUnDeliveryCycles($request, $allItemsUnfiltered);
        $availableDeliveries = $this->getAvailableUnDeliveriesSummary();

        // Collect all issues within selected delivery windows for filtered items
        $filteredItemIds = $filteredItems->pluck('id')->map(fn($v) => (int) $v)->toArray();
        $allIssues = UnRationIssue::with('item')
            ->whereIn('un_ration_item_id', !empty($filteredItemIds) ? $filteredItemIds : [-1])
            ->orderBy('issued_date', 'asc')
            ->orderBy('id', 'asc')
            ->get();

        $issuesInCycleByItem = []; // [cycleIdx][itemId] => ['qty' => float, 'count' => int, 'daily_map' => []]
        $selectedIssues = collect();

        foreach ($cycles as $cIdx => $cyc) {
            $cStart = $cyc['delivery_date'];
            $cEnd = $cyc['end_date'];
            foreach ($allIssues as $iss) {
                $iDate = date('Y-m-d', strtotime($iss->issued_date));
                if ($iDate >= $cStart && $iDate <= $cEnd) {
                    $selectedIssues->push($iss);
                    $iid = (int) $iss->un_ration_item_id;
                    $qty = (float) $iss->quantity;
                    if (!isset($issuesInCycleByItem[$cIdx][$iid])) {
                        $issuesInCycleByItem[$cIdx][$iid] = [
                            'qty' => 0.0,
                            'count' => 0,
                            'daily_map' => [],
                        ];
                    }
                    $issuesInCycleByItem[$cIdx][$iid]['qty'] += $qty;
                    $issuesInCycleByItem[$cIdx][$iid]['count']++;
                    $issuesInCycleByItem[$cIdx][$iid]['daily_map'][$iDate] =
                        ($issuesInCycleByItem[$cIdx][$iid]['daily_map'][$iDate] ?? 0.0) + $qty;
                }
            }
        }

        $totalReceivedAllCycles = 0.0;
        $deliveryCyclesPayload = [];
        $aggregatedItems = [];

        foreach ($cycles as $cIdx => $cyc) {
            $bfArr = (array) $cyc['bf_stocks'];
            $initArr = (array) $cyc['initial_stocks'];
            $cycItems = [];
            $cycRecTotal = 0.0;
            $cycIssTotal = 0.0;
            $cycIssueEvents = 0;

            foreach ($filteredItems as $it) {
                $iid = (int) $it->id;
                $sId = (string) $iid;
                $bf = round((float) ($bfArr[$sId] ?? 0.0), 2);
                $rec = round((float) ($initArr[$sId] ?? 0.0), 2);
                $totStk = round($bf + $rec, 2);
                $issInfo = $issuesInCycleByItem[$cIdx][$iid] ?? ['qty' => 0.0, 'count' => 0, 'daily_map' => []];
                $issQty = round((float) $issInfo['qty'], 2);
                $closing = round($totStk - $issQty, 2);

                $cycRecTotal += $rec;
                $cycIssTotal += $issQty;
                $cycIssueEvents += $issInfo['count'];

                if ($bf > 0 || $rec > 0 || $issQty > 0) {
                    $cycItems[] = [
                        'id' => $iid,
                        'code' => $it->unrs_code ?: $iid,
                        'subs_unrs' => $it->subs_unrs ?? '',
                        'name' => $it->name,
                        'category' => $it->category,
                        'unit' => $it->unit,
                        'bf_stock' => $bf,
                        'received_stock' => $rec,
                        'total_stock' => $totStk,
                        'issued_stock' => $issQty,
                        'closing_stock' => $closing,
                        'issue_count' => $issInfo['count'],
                        'daily_map' => $issInfo['daily_map'],
                    ];
                }

                if (!isset($aggregatedItems[$iid])) {
                    $aggregatedItems[$iid] = [
                        'id' => $iid,
                        'code' => $it->unrs_code ?: $iid,
                        'subs_unrs' => $it->subs_unrs ?? '',
                        'name' => $it->name,
                        'category' => $it->category,
                        'sub_category' => $it->sub_category ?? '',
                        'unit' => $it->unit,
                        'stock_level' => (float) $it->stock_level,
                        'estimated_opening_stock' => $bf,
                        'received_stock' => 0.0,
                        'total_issued' => 0.0,
                        'issue_count' => 0,
                        'daily_map' => [],
                    ];
                }
                $aggregatedItems[$iid]['received_stock'] = round($aggregatedItems[$iid]['received_stock'] + $rec, 2);
                $aggregatedItems[$iid]['estimated_opening_stock'] = round($aggregatedItems[$iid]['estimated_opening_stock'] + $rec, 2);
                $aggregatedItems[$iid]['total_issued'] = round($aggregatedItems[$iid]['total_issued'] + $issQty, 2);
                $aggregatedItems[$iid]['issue_count'] += $issInfo['count'];
                foreach ($issInfo['daily_map'] as $dKey => $dVal) {
                    $aggregatedItems[$iid]['daily_map'][$dKey] =
                        round(($aggregatedItems[$iid]['daily_map'][$dKey] ?? 0.0) + $dVal, 2);
                }
            }

            $totalReceivedAllCycles += $cycRecTotal;
            $deliveryCyclesPayload[] = [
                'delivery_id' => $cyc['delivery_id'],
                'delivery_note_no' => $cyc['delivery_note_no'],
                'delivery_date' => $cyc['delivery_date'],
                'end_date' => $cyc['end_date'],
                'dates' => $cyc['dates'],
                'total_received_qty' => round($cycRecTotal, 2),
                'total_issued_qty' => round($cycIssTotal, 2),
                'items_count' => count($cycItems),
                'issue_events_count' => $cycIssueEvents,
                'cycle_items' => $cycItems,
            ];
        }

        $dateRange = [
            'period' => 'delivery',
            'start_date' => !empty($cycles) ? $cycles[0]['delivery_date'] : date('Y-m-d'),
            'end_date' => !empty($cycles) ? end($cycles)['end_date'] : date('Y-m-d'),
            'label' => count($cycles) === 1
                ? "Note {$cycles[0]['delivery_note_no']} ({$cycles[0]['delivery_date']} – {$cycles[0]['end_date']})"
                : (count($cycles) > 1
                    ? count($cycles) . " Delivery Notes (" . $cycles[0]['delivery_date'] . " – " . end($cycles)['end_date'] . ")"
                    : "No Delivery Notes Selected"),
        ];

        $issuedItemsOnly = array_values(array_filter($aggregatedItems, fn($it) => $it['total_issued'] > 0));
        usort($issuedItemsOnly, fn($a, $b) => $b['total_issued'] <=> $a['total_issued']);

        $totalQty = 0.0;
        $categoryTotals = [];
        $dailyTotals = [];
        foreach ($selectedIssues as $iss) {
            $q = (float) $iss->quantity;
            $totalQty += $q;
            $cat = $iss->item ? ($iss->item->category ?: 'General') : 'General';
            $categoryTotals[$cat] = ($categoryTotals[$cat] ?? 0) + $q;
            $dKey = substr((string) $iss->issued_date, 0, 10);
            $dailyTotals[$dKey] = ($dailyTotals[$dKey] ?? 0) + $q;
        }

        return [
            'success' => true,
            'source' => 'un',
            'source_label' => 'UN Food Rations (PO 4500183660)',
            'source_flag' => '🇺🇳',
            'period' => 'delivery',
            'date_range' => $dateRange,
            'selected_category' => $category,
            'search_query' => $search,
            'categories' => ['All', 'Ambient', 'Chilled', 'Frozen'],
            'available_deliveries' => $availableDeliveries,
            'delivery_cycles' => $deliveryCyclesPayload,
            'summary' => [
                'total_quantity_issued' => round($totalQty, 2),
                'total_received_qty' => round($totalReceivedAllCycles, 2),
                'total_items_issued' => count($issuedItemsOnly),
                'total_issue_events' => $selectedIssues->count(),
                'selected_deliveries_count' => count($cycles),
                'active_categories_count' => count($categoryTotals),
            ],
            'category_totals' => $categoryTotals,
            'daily_totals' => $dailyTotals,
            'top_items' => array_slice($issuedItemsOnly, 0, 5),
            'items' => !empty($issuedItemsOnly) ? $issuedItemsOnly : array_values(array_filter($aggregatedItems, fn($it) => $it['received_stock'] > 0)),
            'raw_issues' => [],
        ];
    }

    /**
     * Common formatting for Daily, Weekly, and Monthly reports
     */
    private function formatReportPayload(
        string $source,
        string $sourceLabel,
        string $sourceFlag,
        string $period,
        array $dateRange,
        $issues,
        $allItems,
        array $categoriesList,
        string $codeField,
        string $selectedCategory,
        string $searchQuery
    ): array {
        $totalQty = 0;
        $categoryTotals = [];
        $dailyTotals = [];
        $itemIssuesMap = [];

        foreach ($issues as $issue) {
            $qty = (float) $issue->quantity;
            $totalQty += $qty;

            $item = $issue->item;
            if (!$item) continue;

            $cat = $item->category ?: 'General';
            $categoryTotals[$cat] = ($categoryTotals[$cat] ?? 0) + $qty;

            $dateKey = substr((string)$issue->issued_date, 0, 10);
            $dailyTotals[$dateKey] = ($dailyTotals[$dateKey] ?? 0) + $qty;

            $itemId = $item->id;
            if (!isset($itemIssuesMap[$itemId])) {
                $itemIssuesMap[$itemId] = [
                    'id' => $item->id,
                    'code' => $item->$codeField ?: ($source === 'sl' ? ('SLRS-' . $item->id) : $item->id),
                    'subs_unrs' => $item->subs_unrs ?? '',
                    'name' => $item->name,
                    'category' => $item->category,
                    'sub_category' => $item->sub_category ?? '',
                    'unit' => $item->unit,
                    'stock_level' => (float)$item->stock_level,
                    'total_issued' => 0,
                    'issue_count' => 0,
                    'daily_map' => [],
                    'issues' => []
                ];
            }

            $itemIssuesMap[$itemId]['total_issued'] += $qty;
            $itemIssuesMap[$itemId]['issue_count']++;
            $itemIssuesMap[$itemId]['daily_map'][$dateKey] = ($itemIssuesMap[$itemId]['daily_map'][$dateKey] ?? 0) + $qty;

            $itemIssuesMap[$itemId]['issues'][] = [
                'id' => $issue->id,
                'quantity' => $qty,
                'issued_date' => $dateKey,
                'notes' => $issue->notes ?? '',
                'created_at' => $issue->created_at ? $issue->created_at->format('h:i A') : ''
            ];
        }

        // Sort items by total quantity issued descending
        uasort($itemIssuesMap, function ($a, $b) {
            return $b['total_issued'] <=> $a['total_issued'];
        });

        // Top 5 consumed items
        $topItems = array_slice(array_values($itemIssuesMap), 0, 5);

        // For Monthly / Weekly, prepare complete items list or issued-only based on period
        $tableItems = array_values($itemIssuesMap);

        // If monthly, calculate estimated opening stock (Current Stock + Total Issued in Period)
        if ($period === 'monthly') {
            foreach ($tableItems as &$it) {
                $it['estimated_opening_stock'] = round($it['stock_level'] + $it['total_issued'], 2);
            }
            unset($it);
        }

        return [
            'success' => true,
            'source' => $source,
            'source_label' => $sourceLabel,
            'source_flag' => $sourceFlag,
            'period' => $period,
            'date_range' => $dateRange,
            'selected_category' => $selectedCategory,
            'search_query' => $searchQuery,
            'categories' => $categoriesList,
            'summary' => [
                'total_quantity_issued' => round($totalQty, 2),
                'total_items_issued' => count($itemIssuesMap),
                'total_issue_events' => $issues->count(),
                'active_categories_count' => count($categoryTotals),
            ],
            'category_totals' => $categoryTotals,
            'daily_totals' => $dailyTotals,
            'top_items' => $topItems,
            'items' => $tableItems,
            'raw_issues' => $period === 'daily' ? $issues->map(function ($iss) use ($codeField, $source) {
                return [
                    'id' => $iss->id,
                    'item_id' => $iss->item ? $iss->item->id : null,
                    'item_code' => $iss->item ? ($iss->item->$codeField ?: $iss->item->id) : '',
                    'item_name' => $iss->item ? $iss->item->name : 'Unknown Item',
                    'category' => $iss->item ? $iss->item->category : '',
                    'unit' => $iss->item ? $iss->item->unit : '',
                    'quantity' => (float)$iss->quantity,
                    'stock_level' => $iss->item ? (float)$iss->item->stock_level : 0,
                    'issued_date' => substr((string)$iss->issued_date, 0, 10),
                    'notes' => $iss->notes,
                    'time' => $iss->created_at ? $iss->created_at->format('h:i A') : ''
                ];
            }) : []
        ];
    }

    /**
     * Export Daily, Weekly, or Monthly Report as Excel (.xlsx)
     */
    public function exportExcel(Request $request)
    {
        $source = $request->input('source', 'sl');
        if ($source === 'un') {
            return $this->exportUnMatrixExcel($request);
        }

        $reportData = $this->getReportData($request)->getData(true);

        $tempJson = tempnam(sys_get_temp_dir(), 'ration_rep_json_') . '.json';
        file_put_contents($tempJson, json_encode($reportData));

        $tempXlsx = tempnam(sys_get_temp_dir(), 'ration_report_') . '.xlsx';

        $pythonBin = 'C:\\Users\\msi\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';
        if (!file_exists($pythonBin)) {
            $pythonBin = 'python';
        }
        $scriptPath = base_path('scripts/generate_rations_report_excel.py');

        $cmd = escapeshellarg($pythonBin) . ' ' . escapeshellarg($scriptPath) . ' ' . escapeshellarg($tempXlsx) . ' ' . escapeshellarg($tempJson) . ' 2>&1';
        $output = shell_exec($cmd);

        @unlink($tempJson);

        if (!file_exists($tempXlsx) || filesize($tempXlsx) === 0) {
            return response()->json(['message' => 'Failed to generate Excel report', 'output' => $output], 500);
        }

        $source = $reportData['source'] ?? 'sl';
        $period = $reportData['period'] ?? 'daily';
        $startDate = $reportData['date_range']['start_date'] ?? date('Y-m-d');
        $filename = strtoupper("{$source}_RATIONS_{$period}_REPORT_{$startDate}.xlsx");

        $fileContents = file_get_contents($tempXlsx);
        @unlink($tempXlsx);

        return response($fileContents, 200, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition' => 'attachment; filename="' . $filename . '"',
            'Content-Length' => strlen($fileContents),
            'Cache-Control' => 'no-cache, no-store, must-revalidate',
            'Pragma' => 'no-cache',
            'Expires' => '0',
        ]);
    }

    /**
     * Export UN Rations Report (Daily / Weekly / Monthly / Delivery Notes) in horizontal UN Matrix format
     */
    private function exportUnMatrixExcel(Request $request)
    {
        $period = $request->input('period', 'daily');
        $category = $request->input('category', 'All');
        $search = trim((string) $request->input('search', ''));

        $itemQuery = UnRationItem::query();
        if ($category !== 'All' && !empty($category)) {
            $itemQuery->where('category', $category);
        }
        if (!empty($search)) {
            $itemQuery->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('unrs_code', 'like', "%{$search}%")
                  ->orWhere('subs_unrs', 'like', "%{$search}%");
            });
        }
        $items = $itemQuery->orderByRaw('CAST(unrs_code AS UNSIGNED) ASC, unrs_code ASC')->get();

        if ($period === 'delivery') {
            $cycles = $this->buildUnDeliveryCycles($request, $items);
            if (empty($cycles)) {
                return response()->json(['message' => 'No matching received delivery notes found to export.'], 422);
            }

            $allIssues = UnRationIssue::all();
            $issuesMap = [];
            foreach ($allIssues as $iss) {
                $id = (string) $iss->un_ration_item_id;
                $dDot = date('Y.m.d', strtotime($iss->issued_date));
                $issuesMap[$id][$dDot] = ($issuesMap[$id][$dDot] ?? 0.0) + (float) $iss->quantity;
            }

            $firstDate = $cycles[0]['delivery_date'] ?? date('Y-m-d');
            if (count($cycles) === 1) {
                $safeNote = preg_replace('/[^A-Za-z0-9_-]/', '_', (string) $cycles[0]['delivery_note_no']);
                $filename = strtoupper("UN_RATIONS_DELIVERY_{$safeNote}") . '.xlsx';
            } else {
                $filename = strtoupper("UN_RATIONS_DELIVERIES_" . count($cycles) . "_NOTES_{$firstDate}") . '.xlsx';
            }
        } else {
            $dateRange = $this->resolveDateRange('un', $period, $request);
            $startDate = $dateRange['start_date'];
            $endDate = $dateRange['end_date'];

            // Precompute deliveries grouped by date and issues across all time for exact B/F & delivery-date splitting
            $deliveries = UnRationDelivery::where('status', 'Received')
                ->with('items')
                ->orderBy('delivery_date', 'asc')
                ->orderBy('id', 'asc')
                ->get();

            $delivByDate = [];
            $delivNotesByDate = [];
            foreach ($deliveries as $del) {
                $delDate = $del->delivery_date ? date('Y-m-d', strtotime($del->delivery_date)) : null;
                if (!$delDate) continue;
                if (!isset($delivByDate[$delDate])) {
                    $delivByDate[$delDate] = [];
                    $delivNotesByDate[$delDate] = [];
                }
                if ($del->delivery_note_no && !in_array($del->delivery_note_no, $delivNotesByDate[$delDate], true)) {
                    $delivNotesByDate[$delDate][] = $del->delivery_note_no;
                }
                foreach ($del->items as $dItem) {
                    $id = (int) $dItem->un_ration_item_id;
                    $delivByDate[$delDate][$id] = ($delivByDate[$delDate][$id] ?? 0.0) + (float) $dItem->qty_received;
                }
            }

            $allIssues = UnRationIssue::all();
            $issuesByDate = [];
            $issuesMap = [];
            foreach ($allIssues as $iss) {
                $id = (int) $iss->un_ration_item_id;
                $issDate = date('Y-m-d', strtotime($iss->issued_date));
                $qty = (float) $iss->quantity;
                $issuesByDate[$issDate][$id] = ($issuesByDate[$issDate][$id] ?? 0.0) + $qty;
                if ($issDate >= $startDate && $issDate <= $endDate) {
                    $dDot = date('Y.m.d', strtotime($iss->issued_date));
                    $issuesMap[(string) $id][$dDot] = ($issuesMap[(string) $id][$dDot] ?? 0.0) + $qty;
                }
            }

            // Split [startDate, endDate] at every delivery date strictly inside (startDate, endDate]
            $splitDates = [$startDate];
            foreach (array_keys($delivByDate) as $dDate) {
                if ($dDate > $startDate && $dDate <= $endDate && !in_array($dDate, $splitDates, true)) {
                    $splitDates[] = $dDate;
                }
            }
            sort($splitDates);

            $cycles = [];
            $segCount = count($splitDates);
            for ($sIdx = 0; $sIdx < $segCount; $sIdx++) {
                $segStart = $splitDates[$sIdx];
                $segEnd = ($sIdx < $segCount - 1)
                    ? date('Y-m-d', strtotime($splitDates[$sIdx + 1] . ' -1 day'))
                    : $endDate;

                $bfMap = [];
                $initMap = [];
                $hasAnyBf = false;
                $hasAnyInit = false;

                foreach ($items as $it) {
                    $id = (int) $it->id;

                    $recBefore = 0.0;
                    foreach ($delivByDate as $dDate => $dItems) {
                        if ($dDate < $segStart) {
                            $recBefore += $dItems[$id] ?? 0.0;
                        }
                    }
                    $issBefore = 0.0;
                    foreach ($issuesByDate as $iDate => $iItems) {
                        if ($iDate < $segStart) {
                            $issBefore += $iItems[$id] ?? 0.0;
                        }
                    }
                    $bfVal = round($recBefore - $issBefore, 2);
                    if (abs($bfVal) > 0.001) {
                        $hasAnyBf = true;
                    }
                    $bfMap[(string) $id] = max(0.0, $bfVal);

                    $recInSeg = 0.0;
                    foreach ($delivByDate as $dDate => $dItems) {
                        if ($dDate >= $segStart && $dDate <= $segEnd) {
                            $recInSeg += $dItems[$id] ?? 0.0;
                        }
                    }
                    $initVal = round($recInSeg, 2);
                    if ($initVal > 0.0) {
                        $hasAnyInit = true;
                    }
                    $initMap[(string) $id] = $initVal;
                }

                $segDates = [];
                $hasAnyIssueInSeg = false;
                $cur = strtotime($segStart);
                $endTsSeg = strtotime($segEnd);
                while ($cur <= $endTsSeg) {
                    $dDash = date('Y-m-d', $cur);
                    if (!empty($issuesByDate[$dDash])) {
                        $hasAnyIssueInSeg = true;
                    }
                    $segDates[] = date('Y.m.d', $cur);
                    $cur = strtotime('+1 day', $cur);
                }

                // Skip empty zero-stock preamble before the first delivery when more segments follow
                if ($sIdx === 0 && $segCount > 1 && !$hasAnyBf && !$hasAnyInit && !$hasAnyIssueInSeg) {
                    continue;
                }

                $cycles[] = [
                    'delivery_id' => count($cycles) + 1,
                    'delivery_note_no' => !empty($delivNotesByDate[$segStart])
                        ? implode(' / ', $delivNotesByDate[$segStart])
                        : (strtoupper($period) . " ({$segStart} - {$segEnd})"),
                    'delivery_date' => $segStart,
                    'meal_period' => ucfirst($period),
                    'dates' => $segDates,
                    'bf_stocks' => (object) $bfMap,
                    'initial_stocks' => (object) $initMap,
                ];
            }

            $filename = strtoupper("UN_RATIONS_{$period}_REPORT_{$startDate}") . '.xlsx';
        }

        $payload = [
            'items' => $items->toArray(),
            'issues' => (object) $issuesMap,
            'cycles' => $cycles,
        ];

        $tempJson = tempnam(sys_get_temp_dir(), 'un_rep_json_') . '.json';
        file_put_contents($tempJson, json_encode($payload));

        $tempXlsx = tempnam(sys_get_temp_dir(), 'un_rep_xlsx_') . '.xlsx';

        $pythonBin = 'C:\\Users\\msi\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';
        if (!file_exists($pythonBin)) {
            $pythonBin = 'python';
        }
        $scriptPath = base_path('scripts/generate_un_excel.py');

        $cmd = escapeshellarg($pythonBin) . ' ' . escapeshellarg($scriptPath) . ' ' . escapeshellarg($tempXlsx) . ' ' . escapeshellarg($tempJson) . ' 2>&1';
        $output = shell_exec($cmd);

        @unlink($tempJson);

        if (!file_exists($tempXlsx) || filesize($tempXlsx) === 0) {
            return response()->json(['message' => 'Failed to generate UN Matrix Excel report', 'output' => $output], 500);
        }

        $fileContents = file_get_contents($tempXlsx);
        @unlink($tempXlsx);

        return response($fileContents, 200, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition' => 'attachment; filename="' . $filename . '"',
            'Content-Length' => strlen($fileContents),
            'Cache-Control' => 'no-cache, no-store, must-revalidate',
            'Pragma' => 'no-cache',
            'Expires' => '0',
        ]);
    }

    /**
     * Export Daily, Weekly, or Monthly Report as PDF (.pdf)
     */
    public function exportPdf(Request $request)
    {
        $reportData = $this->getReportData($request)->getData(true);

        $tempJson = tempnam(sys_get_temp_dir(), 'ration_pdf_json_') . '.json';
        file_put_contents($tempJson, json_encode($reportData));

        $tempPdf = tempnam(sys_get_temp_dir(), 'ration_pdf_') . '.pdf';

        $pythonBin = 'C:\\Users\\msi\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';
        if (!file_exists($pythonBin)) {
            $pythonBin = 'python';
        }
        $scriptPath = base_path('scripts/generate_rations_report_pdf.py');

        $cmd = escapeshellarg($pythonBin) . ' ' . escapeshellarg($scriptPath) . ' ' . escapeshellarg($tempPdf) . ' ' . escapeshellarg($tempJson) . ' 2>&1';
        $output = shell_exec($cmd);

        @unlink($tempJson);

        if (!file_exists($tempPdf) || filesize($tempPdf) === 0) {
            return response()->json(['message' => 'Failed to generate PDF report', 'output' => $output], 500);
        }

        $source = $reportData['source'] ?? 'sl';
        $period = $reportData['period'] ?? 'daily';
        $startDate = $reportData['date_range']['start_date'] ?? date('Y-m-d');
        $filename = strtoupper("{$source}_RATIONS_{$period}_REPORT_{$startDate}.pdf");

        $fileContents = file_get_contents($tempPdf);
        @unlink($tempPdf);

        return response($fileContents, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="' . $filename . '"',
            'Content-Length' => strlen($fileContents),
            'Cache-Control' => 'no-cache, no-store, must-revalidate',
            'Pragma' => 'no-cache',
            'Expires' => '0',
        ]);
    }

    /**
     * Export Landscape Daily Issue Sheet PDF (In-Stock Items Only) for a selected date range.
     */
    public function exportIssueSheetPdf(Request $request)
    {
        $source = strtolower($request->query('source', 'sl')) === 'un' ? 'un' : 'sl';
        $startDate = $request->query('start_date', date('Y-m-d'));
        $endDate = $request->query('end_date', $startDate);

        if ($source === 'un') {
            $items = \App\Models\UnRationItem::where('stock_level', '>', 0)
                ->orderBy('category')
                ->orderBy('name')
                ->get(['id', 'name', 'category', 'unit', 'stock_level'])
                ->toArray();
        } else {
            $items = \App\Models\RationItem::where('stock_level', '>', 0)
                ->orderBy('category')
                ->orderBy('name')
                ->get(['id', 'name', 'category', 'unit', 'stock_level'])
                ->toArray();
        }

        $payload = [
            'source' => $source,
            'start_date' => $startDate,
            'end_date' => $endDate,
            'items' => $items,
        ];

        $tempJson = tempnam(sys_get_temp_dir(), 'issue_sheet_json_') . '.json';
        file_put_contents($tempJson, json_encode($payload));

        $tempPdf = tempnam(sys_get_temp_dir(), 'issue_sheet_') . '.pdf';

        $pythonCandidates = [
            'C:\\Users\\msi\\AppData\\Local\\Programs\\Python\\Python312\\python.exe',
            'C:\\Users\\acer\\AppData\\Local\\Programs\\Python\\Python312\\python.exe',
            'C:\\Users\\acer\\AppData\\Local\\Programs\\Python\\Python313\\python.exe',
            'C:\\Users\\acer\\AppData\\Local\\Programs\\Python\\Python311\\python.exe',
        ];
        $pythonBin = null;
        foreach ($pythonCandidates as $candidate) {
            if (file_exists($candidate)) {
                $pythonBin = escapeshellarg($candidate);
                break;
            }
        }
        if (!$pythonBin) {
            $pyCheck = trim((string) shell_exec('where py 2>NUL'));
            $pythonBin = $pyCheck !== '' ? 'py' : 'python';
        }
        $scriptPath = base_path('scripts/generate_issue_sheet_pdf.py');

        $cmd = $pythonBin . ' ' . escapeshellarg($scriptPath) . ' ' . escapeshellarg($tempPdf) . ' ' . escapeshellarg($tempJson) . ' 2>&1';
        $output = shell_exec($cmd);

        @unlink($tempJson);

        if (!file_exists($tempPdf) || filesize($tempPdf) === 0) {
            return response()->json(['message' => 'Failed to generate Issue Sheet PDF', 'output' => $output], 500);
        }

        $startDots = str_replace('-', '.', $startDate);
        $endDots = str_replace('-', '.', $endDate);
        $prefix = $source === 'un' ? 'UN' : 'SL';
        $filename = "{$prefix}_RATIONS_ISSUE_SHEET_{$startDots}_TO_{$endDots}_LANDSCAPE.pdf";

        $fileContents = file_get_contents($tempPdf);
        @unlink($tempPdf);

        return response($fileContents, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="' . $filename . '"',
            'Content-Length' => strlen($fileContents),
            'Cache-Control' => 'no-cache, no-store, must-revalidate',
            'Pragma' => 'no-cache',
            'Expires' => '0',
        ]);
    }
}
