/* Generated from this project’s existing independent domain modules. */
(function(root){const modules={};
modules['IdentityPartner']=(()=>{class IdentityRuleError extends Error {
    code;
    constructor(code){
        super(code);
        this.code = code;
    }
}
function need(condition, code) {
    if (!condition) throw new IdentityRuleError(code);
}
const integer = (value, min = 0)=>Number.isSafeInteger(value) && value >= min;
const emptyIdentityState = ()=>({
        heroes: {},
        assignments: {},
        promotion: null
    });
const clone = (value)=>JSON.parse(JSON.stringify(value));
function promotionQuote(tables, inputs) {
    const current = tables.userLevel.find((row)=>row.id === inputs.level);
    const next = tables.userLevel.find((row)=>row.id === inputs.level + 1);
    if (!current || !next) return null;
    const experienceMet = integer(inputs.experience) && inputs.experience >= current.needExp;
    const incomeMet = Number.isFinite(inputs.rate) && inputs.rate >= current.needIncome;
    return {
        current,
        next,
        experienceMet,
        incomeMet,
        canPromote: experienceMet && incomeMet
    };
}
function baseAbility(tables, inputs, partner) {
    const { constant, quadratic, linear, linearPower } = inputs.ability;
    const breakRow = tables.heroBreak.find((row)=>row.id === partner.breakLevel);
    const level = partner.level;
    const ability = partner.aptitude * (constant + quadratic * level ** 2 + linear * level ** linearPower) + (breakRow?.baseAdd ?? 0);
    need(Number.isFinite(ability) && ability >= 0, 'INVALID_BASE_ABILITY');
    return ability;
}
function assignedStore(tables, state, heroId) {
    const slot = tables.storeStaff.find((row)=>state.assignments[row.id] === heroId);
    return slot?.storeId ?? 0;
}
function skillValue(skill) {
    return skill.initAdd + skill.level * skill.levelAdd;
}
function previewStaffRatio(tables, partner, storeId) {
    const store = tables.storeList.find((row)=>row.id === storeId);
    need(store, 'UNKNOWN_STORE');
    return tables.heroStoreSkill.reduce((sum, row)=>{
        const skill = partner.skills[row.id];
        const targets = row.object;
        const target = targets.type === 1 ? store.attributeId : targets.type === 2001 ? storeId : null;
        return skill && skill.level > 0 && partner.level >= row.unlock && target !== null && targets.object.includes(target) ? sum + skillValue(skill) : sum;
    }, 0);
}
function staffOptions(tables, state, inputs, storeId, ratio = (hero)=>previewStaffRatio(tables, hero, storeId)) {
    need(inputs.stores.some((row)=>row.id === storeId && row.status === 10), 'STORE_NOT_OPEN');
    const store = tables.storeList.find((row)=>row.id === storeId);
    need(store, 'UNKNOWN_STORE');
    return Object.values(state.heroes).filter((hero)=>{
        const current = assignedStore(tables, state, hero.id);
        return (current === 0 || current === storeId) && tables.heroMain.some((row)=>row.id === hero.id && row.attributeId === store.attributeId);
    }).map((hero)=>({
            id: hero.id,
            storeId: assignedStore(tables, state, hero.id),
            addRatio: ratio(hero)
        })).sort((left, right)=>right.addRatio - left.addRatio || left.id - right.id);
}
function skillQuote(tables, partner, skillId) {
    const template = tables.heroMain.find((row)=>row.id === partner.id);
    const row = tables.heroStoreSkill.find((skill)=>skill.id === skillId);
    need(template?.storeSkill.includes(skillId) && row, 'SKILL_NOT_IN_TEMPLATE');
    const skill = partner.skills[skillId];
    const level = skill?.level ?? 0;
    const unlocked = !!skill && level > 0 && partner.level >= row.unlock;
    const current = unlocked ? skillValue(skill) : null;
    return {
        row,
        level,
        current,
        unlocked,
        next: unlocked ? level < row.maxLv ? current + skill.levelAdd : null : row.initialValue + row.addValue
    };
}
function checkSpend(inputs, spends) {
    for (const spend of spends)need(inputs.itemCount(spend.id) >= spend.count, 'ITEM_INSUFFICIENT');
}
function sumCosts(rows) {
    const sum = {};
    for (const row of rows){
        need(row?.kind === 1 && integer(row.id, 1) && integer(row.count, 1), 'INVALID_ITEM_COST');
        const count = (sum[row.id]?.count ?? 0) + row.count;
        need(integer(count, 1), 'ITEM_COST_OVERFLOW');
        sum[row.id] = {
            id: row.id,
            kind: row.kind,
            count
        };
    }
    return Object.values(sum);
}
function skillUpgradeQuote(tables, partner, skillId, count) {
    const { row, level, unlocked } = skillQuote(tables, partner, skillId);
    need(unlocked, 'SKILL_NOT_OPEN');
    need(integer(count, 1) && count <= row.maxLv - level, 'SKILL_LEVEL_LIMIT');
    need(row.costType === 2, 'SKILL_PAYMENT_UNSUPPORTED');
    const costs = [];
    for(let n = level; n < level + count; n++){
        const cost = tables.heroSkillUpgrade.find((entry)=>entry.id === n);
        need(cost, 'SKILL_COST_MISSING');
        costs.push(cost);
    }
    if (row.costValue.field === 'itemCalculator') {
        return {
            level: level + count,
            spends: sumCosts(costs.map((cost)=>cost.itemCalculator)),
            training: 0
        };
    }
    need(row.costValue.field === 'expPeixun', 'SKILL_COST_FIELD_UNSUPPORTED');
    need(costs.every((cost)=>integer(cost.expPeixun)), 'INVALID_TRAINING_COST');
    const training = costs.reduce((sum, cost)=>sum + cost.expPeixun, 0);
    need(integer(training), 'INVALID_TRAINING_COST');
    return {
        level: level + count,
        spends: [],
        training
    };
}
function partnerLevelQuote(tables, partner, requested) {
    need(integer(requested, 1), 'INVALID_UPGRADE_COUNT');
    const cap = Math.min(partner.maxLevel, partner.breakMaxLevel);
    const count = Math.max(0, Math.min(requested, cap - partner.level));
    const costs = [];
    for(let level = partner.level; level < partner.level + count; level++){
        const row = tables.heroUpgrade.find((entry)=>entry.id === level);
        need(row, 'HERO_LEVEL_COST_MISSING');
        costs.push(row.cost);
    }
    return {
        level: partner.level + count,
        count,
        spends: sumCosts(costs)
    };
}
const promotionSteps = [
    'show',
    'result',
    'plot',
    'obtain'
];
function planIdentity(tables, state, inputs, action) {
    const next = clone(state);
    const plan = {
        state: next,
        level: inputs.level,
        grants: [],
        spends: [],
        events: []
    };
    switch(action.type){
        case 'promote':
            {
                need(inputs.level === action.fromLevel, 'STALE_IDENTITY_LEVEL');
                need(!next.promotion, 'PROMOTION_PRESENTATION_PENDING');
                const quote = promotionQuote(tables, inputs);
                need(quote?.canPromote, 'PROMOTION_REQUIREMENTS');
                plan.level = quote.next.id;
                plan.grants = clone(quote.next.upgradeRwd);
                plan.events.push({
                    type: 'identityChanged',
                    level: plan.level
                });
                const heroIds = [];
                for (const reward of plan.grants.filter((row)=>row.kind === 7)){
                    const template = tables.heroMain.find((row)=>row.id === reward.id);
                    need(template && reward.count === 1 && !next.heroes[reward.id], 'INVALID_PARTNER_REWARD');
                    const initial = inputs.createPartner(clone(template));
                    need(initial.id === template.id && integer(initial.level, 1), 'INVALID_PARTNER_INITIALIZATION');
                    const partner = {
                        ...clone(initial),
                        baseAbility: 0
                    };
                    partner.baseAbility = baseAbility(tables, inputs, partner);
                    next.heroes[partner.id] = partner;
                    heroIds.push(partner.id);
                    plan.events.push({
                        type: 'partnerAcquired',
                        heroId: partner.id
                    });
                }
                const { prefab, plotId } = quote.next;
                if (prefab || plotId > 0 || heroIds.length) {
                    const step = prefab ? 'show' : plotId > 0 ? 'plot' : 'obtain';
                    next.promotion = {
                        level: plan.level,
                        prefab,
                        plotId,
                        heroIds,
                        step
                    };
                }
                break;
            }
        case 'advancePromotion':
            {
                const pending = next.promotion;
                need(pending && pending.level === action.level && pending.step === action.step, 'STALE_PROMOTION_STEP');
                const step = promotionSteps.slice(promotionSteps.indexOf(pending.step) + 1).find((step)=>(step !== 'plot' || pending.plotId > 0) && (step !== 'obtain' || pending.heroIds.length > 0));
                next.promotion = step ? {
                    ...pending,
                    step
                } : null;
                break;
            }
        case 'assign':
            {
                const eligible = new Set(staffOptions(tables, state, inputs, action.storeId).map((hero)=>hero.id));
                need(action.slots.length > 0, 'EMPTY_ASSIGNMENT');
                const changes = new Set();
                for (const slot of action.slots){
                    const row = tables.storeStaff.find((row)=>row.id === slot.id && row.storeId === action.storeId);
                    need(row && !changes.has(row.id), 'INVALID_STAFF_SLOT');
                    changes.add(row.id);
                    const previous = next.assignments[row.id] ?? 0;
                    need(previous === slot.fromHeroId, 'STALE_STAFF_SLOT');
                    need(integer(slot.heroId), 'INVALID_PARTNER_ID');
                    if (previous === slot.heroId) continue;
                    need(inputs.slotStatus[row.id] === 10, 'STAFF_SLOT_NOT_OPEN');
                    if (!slot.heroId) {
                        delete next.assignments[row.id];
                        continue;
                    }
                    need(eligible.has(slot.heroId), 'INELIGIBLE_PARTNER');
                    next.assignments[row.id] = slot.heroId;
                }
                const assigned = Object.values(next.assignments);
                need(new Set(assigned).size === assigned.length, 'PARTNER_ASSIGNED_TWICE');
                if (action.slots.some((slot)=>slot.heroId !== slot.fromHeroId)) {
                    plan.events.push({
                        type: 'assignmentChanged',
                        storeId: action.storeId
                    });
                }
                break;
            }
        case 'upgradeSkill':
            {
                const partner = next.heroes[action.heroId];
                need(partner, 'PARTNER_NOT_OWNED');
                need((partner.skills[action.skillId]?.level ?? 0) === action.fromLevel, 'STALE_SKILL_LEVEL');
                need(action.selectType === '', 'SKILL_PAYMENT_UNSUPPORTED');
                const quote = skillUpgradeQuote(tables, partner, action.skillId, action.count);
                checkSpend(inputs, quote.spends);
                need(partner.trainingExp >= quote.training, 'TRAINING_EXP_INSUFFICIENT');
                plan.spends = quote.spends;
                partner.trainingExp -= quote.training;
                partner.skills[action.skillId].level = quote.level;
                plan.events.push({
                    type: 'partnerChanged',
                    heroId: partner.id,
                    storeId: assignedStore(tables, next, partner.id),
                    reason: 'skill'
                });
                break;
            }
        case 'upgradePartner':
            {
                const partner = next.heroes[action.heroId];
                need(partner, 'PARTNER_NOT_OWNED');
                need(partner.level === action.fromLevel, 'STALE_PARTNER_LEVEL');
                const quote = partnerLevelQuote(tables, partner, action.count);
                need(quote.count > 0, 'PARTNER_LEVEL_LIMIT');
                checkSpend(inputs, quote.spends);
                plan.spends = quote.spends;
                partner.level = quote.level;
                partner.baseAbility = baseAbility(tables, inputs, partner);
                plan.events.push({
                    type: 'partnerChanged',
                    heroId: partner.id,
                    storeId: assignedStore(tables, next, partner.id),
                    reason: 'level'
                });
                break;
            }
    }
    return plan;
}
function identityTaskProgress(state, identityLevel, type, params) {
    if (type === 2) return identityLevel;
    if (type === 17) return Object.keys(state.assignments).length;
    if (type === 24) {
        need(integer(params[0], 1), 'PARTNER_TASK_THRESHOLD_MISSING');
        return Object.values(state.heroes).filter((hero)=>hero.level >= params[0]).length;
    }
}

return {IdentityRuleError,need,emptyIdentityState,promotionQuote,baseAbility,assignedStore,previewStaffRatio,staffOptions,skillQuote,skillUpgradeQuote,partnerLevelQuote,planIdentity,identityTaskProgress};})();
modules['IncomeTarget']=(()=>{const { need }=modules['IdentityPartner'];
const emptyTargetState = ()=>({
        info: null,
        pendingSuccess: null,
        tipsShown: {}
    });
function getStage(rows, id) {
    const row = rows.find((row)=>row.id === id);
    need(row && Number.isSafeInteger(row.needIncome) && row.needIncome > 0 && Number.isSafeInteger(row.time) && row.time > 0, 'TARGET_CONFIG_MISSING');
    return row;
}
function active(info, inputs) {
    return inputs.activityOpen && info.is_show === 1 && info.is_finish === 0 && info.guide_type >= 3 && info.show_time <= inputs.now;
}
function setTimer(info, row, now) {
    const deadline = now + row.time;
    need(Number.isSafeInteger(deadline), 'TARGET_TIME_OVERFLOW');
    return {
        ...info,
        show_time: now,
        end_time: deadline
    };
}
function targetView(rows, state, inputs) {
    const info = state.info;
    if (!info) return null;
    const row = getStage(rows, info.stage_id);
    const showable = inputs.activityOpen && info.is_show === 1 && info.show_time <= inputs.now && info.is_finish === 0;
    const visible = showable && info.guide_type >= 2;
    const live = active(info, inputs);
    const remaining = Math.max(0, info.end_time - inputs.now);
    const expired = live && info.end_time > 0 && remaining === 0 && info.rwd_status === 0;
    let tip = null;
    if (live && Number.isFinite(inputs.rate) && info.end_time > 0 && remaining > 0) {
        for(let index = row.notificationValue.length - 1; index >= 0; index--){
            if (inputs.rate < row.notificationValue[index]) continue;
            if (row.notificationTalk[index] != null && !state.tipsShown[row.id]?.includes(index)) {
                tip = {
                    index,
                    talkId: row.notificationTalk[index]
                };
            }
            break;
        }
    }
    return {
        visible,
        remaining,
        expired,
        encounterStoryPending: showable && info.guide_type === 1,
        initAvailable: visible && info.guide_type === 2,
        expiryPlot: expired && row.avgLose > 0 ? row.avgLose : null,
        successPlot: rows.find((row)=>row.id === state.pendingSuccess)?.avgSuccess ?? null,
        rate: inputs.rate,
        goal: info.target,
        reward: row.rwd,
        tip,
        canRequestDone: live && remaining > 0 && info.rwd_status === 0 && inputs.rate >= info.target,
        canRequestClaim: live && info.rwd_status === 1,
        pendingSuccess: state.pendingSuccess
    };
}
function planTarget(rows, policy, state, inputs, action) {
    need(Number.isSafeInteger(inputs.now) && inputs.now >= 0, 'INVALID_TARGET_TIME');
    need(Number.isFinite(inputs.rate) && inputs.rate >= 0, 'INVALID_TARGET_RATE');
    const plan = {
        state: {
            ...state
        },
        grants: [],
        claimedStage: null
    };
    if (action.type === 'encounter') {
        need(inputs.activityOpen && inputs.encounterAvailable, 'TARGET_ENCOUNTER_NOT_AVAILABLE');
        if (state.info) return plan;
        const row = getStage(rows, policy.firstStage);
        plan.state.info = {
            stage_id: row.id,
            target: row.needIncome,
            guide_type: 1,
            is_show: 1,
            is_finish: 0,
            show_time: 0,
            end_time: 0,
            rwd_status: 0
        };
        return plan;
    }
    if (action.type === 'ackSuccess') {
        need(state.pendingSuccess === action.stageId, 'STALE_TARGET_SUCCESS');
        plan.state.pendingSuccess = null;
        return plan;
    }
    const info = state.info;
    need(inputs.activityOpen && info?.stage_id === action.stageId && info.is_finish === 0, 'STALE_OR_CLOSED_TARGET');
    const row = getStage(rows, info.stage_id);
    const view = targetView(rows, state, inputs);
    switch(action.type){
        case 'guide':
            need(info.guide_type === 1 && action.guideType === 2, 'TARGET_GUIDE_NOT_AVAILABLE');
            plan.state.info = {
                ...info,
                guide_type: action.guideType
            };
            break;
        case 'init':
            need(info.guide_type >= 2 && view.visible, 'TARGET_GUIDE_NOT_COMPLETE');
            if (info.guide_type === 2) {
                plan.state.info = setTimer({
                    ...info,
                    guide_type: 3
                }, row, inputs.now);
            }
            break;
        case 'done':
            need(info.end_time === action.endTime && view.canRequestDone, 'TARGET_NOT_MET_OR_EXPIRED');
            plan.state.info = {
                ...info,
                rwd_status: 1
            };
            break;
        case 'claim':
            {
                need(view.canRequestClaim && state.pendingSuccess === null, 'TARGET_REWARD_NOT_AVAILABLE');
                const nextId = policy.claimNext[row.id];
                need(nextId && nextId > row.id, 'TARGET_CLAIM_OUTSIDE_SCOPE');
                const next = getStage(rows, nextId);
                plan.grants = row.rwd.map((reward)=>({
                        ...reward
                    }));
                plan.claimedStage = row.id;
                plan.state.pendingSuccess = row.id;
                plan.state.info = setTimer({
                    ...info,
                    stage_id: next.id,
                    target: next.needIncome,
                    rwd_status: 0
                }, next, inputs.now);
                break;
            }
        case 'reset':
            need(info.end_time === action.endTime && view.expired, 'TARGET_RESET_NOT_EXPIRED');
            plan.state.info = setTimer(info, row, inputs.now);
            break;
        case 'ackTip':
            need(view.tip?.index === action.index, 'TARGET_TIP_NOT_AVAILABLE');
            plan.state.tipsShown = {
                ...state.tipsShown,
                [row.id]: [
                    ...state.tipsShown[row.id] ?? [],
                    action.index
                ]
            };
            break;
    }
    return plan;
}

return {emptyTargetState,targetView,planTarget};})();
modules['WorkshopCandidate']=(()=>{class WorkshopError extends Error {
    code;
    constructor(code){
        super(code), this.code = code;
        this.name = 'WorkshopError';
    }
}
function requireWorkshop(condition, code) {
    if (!condition) throw new WorkshopError(code);
}
function natural(value, minimum = 0) {
    return Number.isSafeInteger(value) && value >= minimum;
}
function validateProgress(progress, config) {
    const initial = config.initial;
    for (const key of [
        'chapter',
        'model',
        'total_progress',
        'total_section'
    ]){
        requireWorkshop(natural(progress[key], 1) && progress[key] === initial[key], 'WORKSHOP_CHAPTER_SHAPE');
    }
    requireWorkshop(natural(progress.section, 1) && progress.section <= progress.total_section && natural(progress.total_steps, 1) && natural(progress.curr_steps) && progress.curr_steps <= progress.total_steps && natural(progress.now_progress) && progress.now_progress <= progress.total_progress, 'WORKSHOP_PROGRESS_SHAPE');
}
function validateWorkshop(draft, config) {
    const state = draft.workshop;
    if (!state) return;
    requireWorkshop(state.version === 1 && natural(state.revision) && natural(state.cumulativeIncome), 'WORKSHOP_SAVE_SHAPE');
    validateProgress(state.progress, config);
    requireWorkshop(state.revision === state.progress.now_progress && (state.revision === 0 ? state.last === null && state.cumulativeIncome === 0 : state.last !== null), 'WORKSHOP_SAVE_REVISION');
    if (state.last) {
        const last = state.last;
        requireWorkshop(typeof last.row === 'string' && last.row.length > 0 && (last.kind === 'build' || last.kind === 'research') && natural(last.cost) && natural(last.partnerExp) && (last.userExp === null || natural(last.userExp)) && (last.lossRate === null || Number.isFinite(last.lossRate) && last.lossRate >= 0 && last.lossRate <= 1) && (last.eventId === null || natural(last.eventId)), 'WORKSHOP_SAVE_EFFECTS');
    }
}
function openWorkshop(draft, config, host) {
    requireWorkshop(host.entryAllowed, 'WORKSHOP_ENTRY_LOCKED');
    if (draft.workshop) return;
    const progress = {
        ...config.initial
    };
    validateProgress(progress, config);
    requireWorkshop(progress.now_progress === 0 && progress.section === 1 && progress.curr_steps === 0 && natural(config.nextRegion, progress.chapter + 1), 'WORKSHOP_INVALID_INITIAL_CONFIG');
    draft.workshop = {
        version: 1,
        revision: 0,
        progress,
        cumulativeIncome: 0,
        last: null
    };
}
function canNegotiate(progress) {
    return progress.section >= progress.total_section && progress.curr_steps >= progress.total_steps;
}
function quoteKey(state, partner, row) {
    return JSON.stringify([
        state.progress.chapter,
        state.revision,
        partner.id,
        partner.level,
        partner.ability,
        partner.version,
        row.id,
        row.cost,
        row.next.section,
        row.next.curr_steps,
        row.next.total_steps,
        row.partnerExp,
        row.userExp,
        row.cumulativeIncome,
        row.lossRate,
        row.eventId
    ]);
}
function workshopView(draft, config, host) {
    const state = draft.workshop;
    if (!state) return null;
    const progress = {
        ...state.progress
    };
    const full = progress.now_progress >= progress.total_progress;
    const eligible = canNegotiate(progress);
    const row = !full && !eligible ? host.quote(progress, host.partner) : null;
    const kind = full || eligible ? null : progress.curr_steps === 0 ? 'build' : 'research';
    const machines = Array.from({
        length: progress.total_section
    }, (_, index)=>{
        const section = index + 1;
        const built = section < progress.section || section === progress.section && progress.curr_steps > 0;
        const fill = section < progress.section ? 1 : section === progress.section ? progress.curr_steps / progress.total_steps : 0;
        return {
            section,
            built,
            fill
        };
    });
    return {
        progress,
        machines,
        kind,
        cumulativeIncome: state.cumulativeIncome,
        phase: eligible ? 'complete' : progress.now_progress === 0 ? 'unbuilt' : 'researching',
        nextRegion: {
            id: config.nextRegion,
            available: eligible
        },
        quote: row ? {
            key: quoteKey(state, host.partner, row),
            cost: row.cost
        } : null,
        lossPercent: state.last?.lossRate == null ? null : Math.ceil(100 * state.last.lossRate)
    };
}
function applyResearch(draft, config, host, input) {
    requireWorkshop(host.entryAllowed, 'WORKSHOP_ENTRY_LOCKED');
    requireWorkshop(input.onekey === false, 'WORKSHOP_ONEKEY_UNSUPPORTED');
    const previous = draft.workshop;
    requireWorkshop(previous, 'WORKSHOP_NOT_ENTERED');
    const before = previous.progress;
    requireWorkshop(before.now_progress < before.total_progress && !canNegotiate(before), 'WORKSHOP_ALREADY_COMPLETE');
    const kind = before.curr_steps === 0 ? 'build' : 'research';
    const row = host.quote({
        ...previous.progress
    }, host.partner);
    requireWorkshop(row && quoteKey(previous, host.partner, row) === input.quoteKey, 'WORKSHOP_QUOTE_MISSING_OR_STALE');
    const next = {
        ...row.next
    };
    validateProgress(next, config);
    requireWorkshop(next.now_progress === before.now_progress + 1 && (next.section === before.section ? next.curr_steps > before.curr_steps : next.section === before.section + 1 && next.curr_steps === 0 && before.curr_steps >= before.total_steps - 1) && canNegotiate(next) === (next.now_progress === next.total_progress), 'WORKSHOP_INVALID_TRANSITION');
    const last = {
        row: row.id,
        kind,
        cost: row.cost,
        partnerExp: row.partnerExp,
        userExp: row.userExp,
        lossRate: row.lossRate,
        eventId: row.eventId
    };
    const proposed = {
        version: 1,
        revision: previous.revision + 1,
        progress: next,
        cumulativeIncome: row.cumulativeIncome,
        last
    };
    validateWorkshop({
        workshop: proposed
    }, config);
    host.debitCopper(row.cost);
    host.addPartnerExp(row.partnerExp);
    if (row.userExp !== null) host.addUserExp(row.userExp);
    host.setChapterIncome(next.chapter, row.cumulativeIncome);
    draft.workshop = proposed;
    return {
        type: 'workshop.progressCommitted',
        chapter: next.chapter,
        totalProgress: next.now_progress,
        revision: proposed.revision,
        ...last,
        machineAppeared: kind === 'build' ? before.section : null,
        sectionCompleted: before.section !== next.section || canNegotiate(next) ? before.section : null,
        complete: canNegotiate(next)
    };
}
function researchTaskProgress(draft, chapter) {
    const progress = draft.workshop?.progress;
    return progress?.chapter === chapter ? progress.now_progress : 0;
}

return {WorkshopError,requireWorkshop,natural,validateWorkshop,openWorkshop,canNegotiate,workshopView,applyResearch,researchTaskProgress};})();
modules['WorkshopResearchProfile']=(()=>{const { natural, requireWorkshop }=modules['WorkshopCandidate'];
function createV06ResearchProvider(table, policy) {
    requireWorkshop(policy.id === 'p05-v06-recorded-flow-v1' && policy.projection === 'dev-model1-6x5-v1' && natural(policy.partnerId, 1) && typeof policy.allowConditionalProgress4 === 'boolean' && table.schema === 1 && table.id === 'first10m-stage1-recorded-flow-20261102-v01' && table.mode === 'recorded-flow-prototype' && table.sourceVersion === 'video1.1.118.372' && Array.isArray(table.records), 'WORKSHOP_RECORDED_PROFILE_UNSUPPORTED');
    const totalSections = 6;
    const stepsPerSection = 5;
    const totalProgress = totalSections * stepsPerSection;
    function progressAt(n) {
        const complete = n === totalProgress;
        return {
            chapter: 1,
            model: 1,
            now_progress: n,
            total_progress: totalProgress,
            section: complete ? totalSections : Math.floor(n / stepsPerSection) + 1,
            curr_steps: complete ? stepsPerSection : n % stepsPerSection,
            total_steps: stepsPerSection,
            total_section: totalSections
        };
    }
    const config = {
        initial: progressAt(0),
        nextRegion: 2
    };
    const byStep = new Map();
    const ids = new Set();
    for (const row of table.records){
        if (!row.commitSupported) continue;
        const step = row.fromTotalProgress;
        requireWorkshop(typeof row.id === 'string' && row.id.length > 0 && !ids.has(row.id) && row.stageId === 1 && row.modelId === 1 && natural(step) && step < totalProgress && row.toTotalProgress === step + 1 && natural(row.heroLevelMin, 1) && natural(row.heroLevelMax, row.heroLevelMin) && row.hasConsumeMoney && natural(row.consumeMoney, 1) && row.hasHeroExpReward && natural(row.heroExpReward) && row.hasBarrierIncome && natural(row.absoluteBarrierIncome) && row.action === (progressAt(step).curr_steps === 0 ? 'build' : 'research'), 'WORKSHOP_RECORDED_ROW_INVALID');
        ids.add(row.id);
        if (row.evidenceQuality !== 'source-observed') {
            requireWorkshop(step === 4 && row.evidenceQuality === 'conditional-inference', 'WORKSHOP_RECORDED_EVIDENCE_UNSUPPORTED');
            if (!policy.allowConditionalProgress4) continue;
        }
        const entries = byStep.get(step) ?? [];
        requireWorkshop(entries.every((other)=>row.heroLevelMin > other.heroLevelMax || row.heroLevelMax < other.heroLevelMin), 'WORKSHOP_RECORDED_CONTEXT_OVERLAP');
        entries.push({
            ...row
        });
        byStep.set(step, entries);
    }
    const quote = (progress, partner)=>{
        if (partner.id !== policy.partnerId || !natural(progress.now_progress) || progress.now_progress >= totalProgress) return null;
        const current = progressAt(progress.now_progress);
        if (Object.keys(current).some((key)=>current[key] !== progress[key])) return null;
        const row = byStep.get(progress.now_progress)?.find((entry)=>partner.level >= entry.heroLevelMin && partner.level <= entry.heroLevelMax);
        if (!row) return null;
        return {
            id: policy.id + ':' + policy.projection + ':' + row.id,
            cost: row.consumeMoney,
            next: progressAt(row.toTotalProgress),
            partnerExp: row.heroExpReward,
            cumulativeIncome: row.absoluteBarrierIncome,
            userExp: null,
            lossRate: null,
            eventId: null
        };
    };
    return {
        config,
        quote
    };
}

return {createV06ResearchProvider};})();
root.GameDomains=modules;if(typeof module!=="undefined")module.exports=modules;})(globalThis);
