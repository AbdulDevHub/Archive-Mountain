from csp import Constraint, Variable


class TableConstraint(Constraint):
    '''General type of constraint that can be use to implement any type of
       constraint. But might require a lot of space to do so.

       A table constraint explicitly stores the set of satisfying
       tuples of assignments.'''

    def __init__(self, name, scope, satisfyingAssignments):
        '''Init by specifying a name and a set variables the constraint is over.
           Along with a list of satisfying assignments.
           Each satisfying assignment is itself a list, of length equal to
           the number of variables in the constraints scope.
           If sa is a single satisfying assignment, e.g, sa=satisfyingAssignments[0]
           then sa[i] is the value that will be assigned to the variable scope[i].


           Example, say you want to specify a constraint alldiff(A,B,C,D) for
           three variables A, B, C each with domain [1,2,3,4]
           Then you would create this constraint using the call
           c = TableConstraint('example', [A,B,C,D],
                               [[1, 2, 3, 4], [1, 2, 4, 3], [1, 3, 2, 4],
                                [1, 3, 4, 2], [1, 4, 2, 3], [1, 4, 3, 2],
                                [2, 1, 3, 4], [2, 1, 4, 3], [2, 3, 1, 4],
                                [2, 3, 4, 1], [2, 4, 1, 3], [2, 4, 3, 1],
                                [3, 1, 2, 4], [3, 1, 4, 2], [3, 2, 1, 4],
                                [3, 2, 4, 1], [3, 4, 1, 2], [3, 4, 2, 1],
                                [4, 1, 2, 3], [4, 1, 3, 2], [4, 2, 1, 3],
                                [4, 2, 3, 1], [4, 3, 1, 2], [4, 3, 2, 1]])
          as these are the only assignments to A,B,C respectively that
          satisfy alldiff(A,B,C,D)
        '''

        Constraint.__init__(self, name, scope)
        self._name = "TableCnstr_" + name
        self.satAssignments = satisfyingAssignments

    def check(self):
        '''check if current variable assignments are in the satisfying set'''
        assignments = []
        for v in self.scope():
            if v.isAssigned():
                assignments.append(v.getValue())
            else:
                return True
        return assignments in self.satAssignments

    def hasSupport(self, var, val):
        '''check if var=val has an extension to an assignment of all variables in
           constraint's scope that satisfies the constraint. Important only to
           examine values in the variable's current domain as possible extensions'''
        if var not in self.scope():
            return True  # var=val has support on any constraint it does not participate in
        vindex = self.scope().index(var)
        found = False
        for assignment in self.satAssignments:
            if assignment[vindex] != val:
                continue  # this assignment can't work it doesn't make var=val
            found = True  # Otherwise it has potential. Assume found until shown otherwise
            for i, v in enumerate(self.scope()):
                if i != vindex and not v.inCurDomain(assignment[i]):
                    found = False  # Bummer...this assignment didn't work it assigns
                    break  # a value to v that is not in v's curDomain
                    # note we skip checking if val in in var's curDomain
            if found:  # if found still true the assigment worked. We can stop
                break
        return found  # either way found has the right truth value


def findvals(remainingVars, assignment, finalTestfn, partialTestfn=lambda x: True):
    '''Helper function for finding an assignment to the variables of a constraint
       that together with var=val satisfy the constraint. That is, this
       function looks for a supporting tuple.

       findvals uses recursion to build up a complete assignment, one value
       from every variable's current domain, along with var=val.

       It tries all ways of constructing such an assignment (using
       a recursive depth-first search).

       If partialTestfn is supplied, it will use this function to test
       all partial assignments---if the function returns False
       it will terminate trying to grow that assignment.

       It will test all full assignments to "allVars" using finalTestfn
       returning once it finds a full assignment that passes this test.

       returns True if it finds a suitable full assignment, False if none
       exist. (yes we are using an algorithm that is exactly like backtracking!)'''

    # print "==>findvars([",
    # for v in remainingVars: print v.name(), " ",
    # print "], [",
    # for x,y in assignment: print "({}={}) ".format(x.name(),y),
    # print ""

    # sort the variables call the internal version with the variables sorted
    remainingVars.sort(reverse=True, key=lambda v: v.curDomainSize())
    return findvals_(remainingVars, assignment, finalTestfn, partialTestfn)


def findvals_(remainingVars, assignment, finalTestfn, partialTestfn):
    '''findvals_ internal function with remainingVars sorted by the size of
       their current domain'''
    if len(remainingVars) == 0:
        return finalTestfn(assignment)
    var = remainingVars.pop()
    for val in var.curDomain():
        assignment.append((var, val))
        if partialTestfn(assignment):
            if findvals_(remainingVars, assignment, finalTestfn, partialTestfn):
                return True
        assignment.pop()  # (var,val) didn't work since we didn't do the return
    remainingVars.append(var)
    return False


class NValuesConstraint(Constraint):
    '''NValues constraint over a set of variables.  Among the variables in
       the constraint's scope the number that have been assigned
       values in the set 'required_values' is in the range
       [lower_bound, upper_bound] (lower_bound <= #of variables
       assigned 'required_value' <= upper_bound)

       For example, if we have 4 variables V1, V2, V3, V4, each with
       domain [1, 2, 3, 4], then the call
       NValuesConstraint('test_nvalues', [V1, V2, V3, V4], [1,4], 2,
       3) will only be satisfied by assignments such that at least 2
       the V1, V2, V3, V4 are assigned the value 1 or 4, and at most 3
       of them have been assigned the value 1 or 4.

    '''

    def __init__(self, name, scope, required_values, lower_bound, upper_bound):
        Constraint.__init__(self, name, scope)
        self._name = "NValues_" + name
        self._required = required_values
        self._lb = lower_bound
        self._ub = upper_bound

    def check(self):
        assignments = []
        for v in self.scope():
            if v.isAssigned():
                assignments.append(v.getValue())
            else:
                return True
        rv_count = 0

        # print "Checking {} with assignments = {}".format(self.name(), assignments)

        for v in assignments:
            if v in self._required:
                rv_count += 1

        # print "rv_count = {} test = {}".format(rv_count, self._lb <= rv_count and self._ub >= rv_count)

        return self._lb <= rv_count and self._ub >= rv_count

    def hasSupport(self, var, val):
        '''check if var=val has an extension to an assignment of the
           other variable in the constraint that satisfies the constraint

           This implementation is complete. IfAllThenOneConstraint.hasSupport
           can follow the same findvals pattern.
        '''
        # Modified for A3 (AI-assisted): the original
        # findvals search is exponential when no support exists. Each
        # variable is independent here, so it is enough to count, over the
        # other variables, how many must take a required value and how many
        # can. var=val has support iff [lowest, highest] meets [lb, ub].
        if var not in self._scope:
            return True  # var=val has support on any constraint it does not participate in
        lowest = highest = 1 if val in self._required else 0
        for v in self._scope:
            if v is var:
                continue
            dom = v.curDomain()
            hits = 0
            for d in dom:
                if d in self._required:
                    hits += 1
            if hits:
                highest += 1
                if hits == len(dom):
                    lowest += 1
        return lowest <= self._ub and highest >= self._lb

    def revise(self, reasonVar, reasonVal):
        '''Added for A3 (AI-assisted): make every value of this constraint GAC in linear
        time. Same test as hasSupport, but the must/can totals are counted
        once per pass. Repeats until nothing changes. Returns the list of
        variables whose domains shrank, or None on a domain wipe-out.'''
        changed = []
        while True:
            info = []
            must = can = 0
            for v in self._scope:
                dom = v.curDomain()
                hits = 0
                for d in dom:
                    if d in self._required:
                        hits += 1
                is_must = 1 if hits == len(dom) else 0
                is_can = 1 if hits else 0
                must += is_must
                can += is_can
                info.append((v, dom, is_must, is_can))
            pruned_any = False
            for v, dom, is_must, is_can in info:
                if v.isAssigned() or is_must or not is_can:
                    continue  # a fixed-type domain is supported iff the totals fit
                base_low = must - is_must
                base_high = can - is_can
                for d in dom:
                    hit = 1 if d in self._required else 0
                    if base_low + hit > self._ub or base_high + hit < self._lb:
                        v.pruneValue(d, reasonVar, reasonVal)
                        pruned_any = True
                        if v not in changed:
                            changed.append(v)
                if v.curDomainSize() == 0:
                    return None
            if must > self._ub or can < self._lb:
                return None  # no assignment can satisfy the count
            if not pruned_any:
                return changed


class IfAllThenOneConstraint(Constraint):
    '''Conditional constraint.

    The constraint is satisfied unless every left_side variable equals the
    value in the same position of left_values. left_side and left_values
    are the same length and are paired by index. When that antecedent
    holds, some variable in right_side must take a value that appears in
    right_values. right_values is a set: any one of those values, on any
    one of the right_side variables, is enough.

    Example: if cell (r, c) is 'M' and the cell above it is water, the
    cell to the right has to continue a horizontal ship.

        IfAllThenOneConstraint(
            'm-goes-right',
            [sym_at(r, c), sym_at(r - 1, c)],
            [sym_at(r, c + 1)],
            ['M', '.'],
            ['M', '>'])

    sym_at is defined in battle.py. hasSupport is what GAC calls. check
    may treat a partial assignment as satisfied (return True when any
    variable in the scope is still unassigned).
    '''

    def __init__(self, name, left_side, right_side, left_values, right_values):
        Constraint.__init__(self, name, left_side + right_side)
        self._name = "IfAllThenOne_" + name
        self._ls = left_side
        self._rs = right_side
        self._lv = left_values
        self._rv = right_values

    def check(self):
        '''Return True if the current assignment satisfies the constraint.

        Return True immediately when any variable in the scope is
        unassigned. Otherwise apply the antecedent/consequent rule in the
        class docstring.
        '''
        for v in self._scope:
            if not v.isAssigned():
                return True
        for v, lv in zip(self._ls, self._lv):
            if v.getValue() != lv:
                return True  # antecedent is false, so the rule holds
        for v in self._rs:
            if v.getValue() in self._rv:
                return True
        return False

    def hasSupport(self, var, val):
        '''Return True if var=val extends to a satisfying assignment.

        Only values in each other variable's current domain may be used.
        Follow NValuesConstraint.hasSupport: findvals can build the
        extension, and the same test can accept a partial assignment when
        that assignment can still be completed to a satisfying one.

        findvals does not call setValue. The list it passes to the test
        is the candidate tuple. check() reads getValue(), so a test that
        calls check() sees every variable as unassigned and accepts every
        tuple. Read the list. self.scope() returns a copy, so removing
        var from the list passed to findvals does not change this
        constraint's scope.
        '''
        # Implemented for A3 (AI-assisted). Every
        # variable can be chosen independently, so no search is needed:
        # var=val is supported if some left-side variable can break the
        # antecedent, or else some right-side variable can satisfy the
        # consequent. Values come from current domains, with var fixed to val.
        if var not in self._scope:
            return True

        def options(v):
            return [val] if v is var else v.curDomain()

        for v, lv in zip(self._ls, self._lv):
            for d in options(v):
                if d != lv:
                    return True
        for v in self._rs:
            for d in options(v):
                if d in self._rv:
                    return True
        return False
