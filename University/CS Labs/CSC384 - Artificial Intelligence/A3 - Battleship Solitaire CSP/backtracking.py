from csp import Constraint, Variable, CSP
from constraints import *
import random
from collections import deque


class UnassignedVars:
    '''class for holding the unassigned variables of a CSP. We can extract
       from, re-initialize it, and return variables to it.  Object is
       initialized by passing a select_criteria (to determine the
       order variables are extracted) and the CSP object.

       select_criteria = ['random', 'fixed', 'mrv'] with
       'random' == select a random unassigned variable
       'fixed'  == follow the ordering of the CSP variables (i.e.,
                   csp.variables()[0] before csp.variables()[1]
       'mrv'    == select the variable with minimum values in its current domain
                   break ties by the ordering in the CSP variables.
    '''

    def __init__(self, select_criteria, csp):
        if select_criteria not in ['random', 'fixed', 'mrv', 'domwdeg']:
            pass  # print "Error UnassignedVars given an illegal selection criteria {}. Must be one of 'random', 'stack', 'queue', or 'mrv'".format(select_criteria)
        self.unassigned = list(csp.variables())
        self.csp = csp
        self._select = select_criteria
        if select_criteria == 'fixed':
            # reverse unassigned list so that we can add and extract from the back
            self.unassigned.reverse()
        if select_criteria == 'domwdeg':
            # A3 addition: every variable starts with weight 1 per
            # constraint it is in. GacEnforce adds 1 to each variable of a
            # constraint that causes a wipe-out (see GacEnforce).
            csp.wdeg = {id(v): len(csp.constraintsOf(v)) for v in self.unassigned}

    def extract(self):
        if not self.unassigned:
            pass  # print "Warning, extracting from empty unassigned list"
            return None
        if self._select == 'random':
            i = random.randint(0, len(self.unassigned) - 1)
            nxtvar = self.unassigned[i]
            self.unassigned[i] = self.unassigned[-1]
            self.unassigned.pop()
            return nxtvar
        if self._select == 'fixed':
            return self.unassigned.pop()
        if self._select == 'mrv':
            nxtvar = min(self.unassigned, key=lambda v: v.curDomainSize())
            self.unassigned.remove(nxtvar)
            return nxtvar
        if self._select == 'domwdeg':
            # A3 addition, AI-assisted (dom/wdeg): smallest current domain divided by
            # failure weight. Variables with one value left go first.
            wdeg = self.csp.wdeg
            nxtvar = min(self.unassigned,
                         key=lambda v: v.curDomainSize() / wdeg[id(v)])
            self.unassigned.remove(nxtvar)
            return nxtvar

    def empty(self):
        return len(self.unassigned) == 0

    def insert(self, var):
        if id(var) not in self.csp._var_index:
            pass  # print "Error, trying to insert variable {} in unassigned that is not in the CSP problem".format(var.name())
        else:
            self.unassigned.append(var)


def bt_search(algo, csp, variableHeuristic, allSolutions, trace, accept=None, partial_ok=None):
    '''Main interface routine for calling different forms of backtracking search
       algorithm is one of ['BT', 'FC', 'GAC']
       csp is a CSP object specifying the csp problem to solve
       variableHeuristic is one of ['random', 'fixed', 'mrv']
       allSolutions True or False. True means we want to find all solutions.
       trace True or False. True means turn on tracing of the algorithm

       bt_search returns a list of solutions. Each solution is itself a list
       of pairs (var, value). Where var is a Variable object, and value is
       a value from its domain.

       accept (added for A3) is an optional function on a complete
       solution. GAC keeps a completion only if accept returns True, so
       with allSolutions False the search stops at the first accepted
       completion. The default keeps every completion.

       partial_ok (added for A3) is an optional function with no
       arguments, called after each successful GacEnforce. If it returns
       False the current branch is treated like a domain wipe-out. It must
       only reject states with no accepted completion.

       The battleship tests need 'GAC'. Forward checking ('FC') is not
       required and is not implemented here. Row and column constraints
       are NValuesConstraints over a whole line, so GAC has to run on
       constraints of any arity. A binary-only AC-3 never sees them.
    '''
    varHeuristics = ['random', 'fixed', 'mrv', 'domwdeg']
    algorithms = ['BT', 'FC', 'GAC']

    # statistics
    bt_search.nodesExplored = 0

    if variableHeuristic not in varHeuristics:
        pass  # print "Error. Unknown variable heursitics {}. Must be one of {}.".format(
        # variableHeuristic, varHeuristics)
    if algo not in algorithms:
        pass  # print "Error. Unknown algorithm heursitics {}. Must be one of {}.".format(
        # algo, algorithms)

    uv = UnassignedVars(variableHeuristic, csp)
    Variable.clearUndoDict()
    for v in csp.variables():
        v.reset()
    if algo == 'BT':
        solutions = BT(uv, csp, allSolutions, trace)
    elif algo == 'GAC':
        # Root pruning stays for the whole search. The reason (None, None)
        # is never passed to restoreValues, so these deletions are kept.
        # csp.constraints() is a copy; popping it does not change the CSP.
        if GacEnforce(csp.constraints(), csp, None, None) == "DWO":
            solutions = []
        else:
            solutions = GAC(uv, csp, allSolutions, trace, accept, partial_ok)
    else:
        print("ERROR: Unrecognized algo given to bt_search.")
        return

    return solutions, bt_search.nodesExplored


def BT(unAssignedVars, csp, allSolutions, trace):
    '''Backtracking Search. unAssignedVars is the current set of
       unassigned variables.  csp is the csp problem, allSolutions is
       True if you want all solutions trace if you want some tracing
       of variable assignments tried and constraints failed. Returns
       the set of solutions found.

      To handle finding 'allSolutions', at every stage we collect
      up the solutions returned by the recursive  calls, and
      then return a list of all of them.

      If we are only looking for one solution we stop trying
      further values of the variable currently being tried as
      soon as one of the recursive calls returns some solutions.
    '''
    if unAssignedVars.empty():
        if trace: print("{} Solution Found ************************".format(csp.name()))
        soln = []
        for v in csp.variables():
            soln.append((v, v.getValue()))
        return [soln]  # each call returns a list of solutions found
    bt_search.nodesExplored += 1
    solns = []  # so far we have no solutions recursive calls
    nxtvar = unAssignedVars.extract()
    if trace: pass # print("==>Trying {}".format(nxtvar.name()))
    for val in nxtvar.domain():
        if trace and int(nxtvar.name()) >= 50: print("==> {} = {}".format(nxtvar.name(), val))
        nxtvar.setValue(val)
        constraintsOK = True
        for cnstr in csp.constraintsOf(nxtvar):
            if cnstr.numUnassigned() == 0:
                if not cnstr.check():
                    constraintsOK = False
                    if trace: pass # print("<==falsified constraint\n")
                    break
        if constraintsOK:
            new_solns = BT(unAssignedVars, csp, allSolutions, trace)
            if new_solns:
                solns.extend(new_solns)
            if len(solns) > 0 and not allSolutions:
                break  # don't bother with other values of nxtvar
                # as we found a soln.
    nxtvar.unAssign()
    unAssignedVars.insert(nxtvar)
    return solns


def _record_failure(csp, cnstr):
    '''A3 addition: dom/wdeg bookkeeping. The constraint that wiped out a
    domain gets heavier, so its variables are picked earlier later on.'''
    wdeg = getattr(csp, 'wdeg', None)
    if wdeg is not None:
        for v in cnstr._scope:
            wdeg[id(v)] += 1


def GacEnforce(constraints, csp, reasonVar, reasonVal):
    '''Prune values until every queued constraint is GAC.

    constraints is a queue, and it must be a copy. csp.constraints() and
    csp.constraintsOf(var) already return copies; popping them does not
    remove constraints from the CSP.

    reasonVar and reasonVal are the assignment this pruning belongs to.
    Every pruneValue call uses that same pair, so the caller can undo the
    attempt with one Variable.restoreValues(reasonVar, reasonVal). The
    root call from bt_search uses (None, None). Those prunes are never
    restored.
    
    Here is a rough algorithm:
    (Note that this algorithm puts constraints in the queue rather than arcs
    to simplify the code slightly. When a constraint is pulled from the queue,
    it's like pulling all of the arcs involving a constraint in one step.)

    1. While the queue is not empty, pop one constraint.
    2. For each unassigned variable in its scope, and each value still in
       that variable's curDomain(), call hasSupport(var, val). Skip
       assigned variables.
    3. If hasSupport returns False, pruneValue(val, reasonVar, reasonVal).
    4. If the current domain is now empty, return "DWO". Do not keep pruning.
       The caller restores.
    5. Otherwise put every other constraint on this variable back on the
       queue, skipping the constraint just processed and any constraint
       already queued.
    6. When the queue drains, return "OK".

    '''
    # Implemented for A3 (AI-assisted, see A3GenAI.pdf).
    # Constraints that define revise() (NValuesConstraint) prune all their
    # unsupported values in one linear pass instead of one hasSupport call
    # per (variable, value); the result is the same.
    queue = deque(constraints)
    queued = set(id(c) for c in queue)
    while queue:
        cnstr = queue.popleft()
        queued.discard(id(cnstr))
        revise = getattr(cnstr, 'revise', None)
        if revise is not None:
            changed = revise(reasonVar, reasonVal)
            if changed is None:
                _record_failure(csp, cnstr)
                return "DWO"
        else:
            changed = []
            for var in cnstr._scope:
                if var.isAssigned():
                    continue
                pruned = False
                for val in var.curDomain():
                    if not cnstr.hasSupport(var, val):
                        var.pruneValue(val, reasonVar, reasonVal)
                        pruned = True
                if pruned:
                    if var.curDomainSize() == 0:
                        _record_failure(csp, cnstr)
                        return "DWO"
                    changed.append(var)
        for var in changed:
            for other in csp.constraintsOf(var):
                if other is not cnstr and id(other) not in queued:
                    queue.append(other)
                    queued.add(id(other))
    return "OK"


def GAC(unAssignedVars, csp, allSolutions, trace, accept=None, partial_ok=None):
    '''Backtracking with GAC propagation.

    Same search shell as BT. Three substitutions: iterate curDomain()
    rather than domain(), call GacEnforce instead of check(), and
    restoreValues before the next value is tried. Restore on a wipeout
    too, and restore before the early break that stops once one solution
    is enough. domain() is the original list, so a search that walks it
    never notices a prune.
    '''
    if unAssignedVars.empty():
        if trace: print("{} Solution Found ************************".format(csp.name()))
        soln = []
        for v in csp.variables():
            soln.append((v, v.getValue()))
        if accept is not None and not accept(soln):
            return []
        return [soln]
    bt_search.nodesExplored += 1
    solns = []
    nxtvar = unAssignedVars.extract()
    if trace: pass  # print("==>Trying {}".format(nxtvar.name()))
    for val in nxtvar.curDomain():
        if trace and int(nxtvar.name()) >= 50: print("==> {} = {}".format(nxtvar.name(), val))
        nxtvar.setValue(val)
        # Queue only the constraints that mention nxtvar. The reason pair
        # is this assignment, so restoreValues(nxtvar, val) undoes it.
        if (GacEnforce(csp.constraintsOf(nxtvar), csp, nxtvar, val) != "DWO"
                and (partial_ok is None or partial_ok())):
            new_solns = GAC(unAssignedVars, csp, allSolutions, trace, accept, partial_ok)
            if new_solns:
                solns.extend(new_solns)
        Variable.restoreValues(nxtvar, val)
        if len(solns) > 0 and not allSolutions:
            break
    nxtvar.unAssign()
    unAssignedVars.insert(nxtvar)
    return solns
