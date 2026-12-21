from bnetbase import Variable, Factor, BN
import csv
import itertools


def assignments(scope):
    '''Yield every assignment (tuple of values) to the variables in scope, in
    the same row-major order that Factor uses to store its values.'''
    return itertools.product(*[v.domain() for v in scope])


def normalize(factor):
    '''
    Normalize the factor such that its values sum to 1.
    Do not modify the input factor.

    :param factor: a Factor object.
    :return: a new Factor object resulting from normalizing factor.
    '''
    new_factor = Factor("normalize({})".format(factor.name), factor.get_scope())
    total = sum(factor.values)
    if total == 0:
        new_factor.values = list(factor.values)
    else:
        new_factor.values = [v / total for v in factor.values]
    return new_factor


def restrict(factor, variable, value):
    '''
    Restrict a factor by assigning value to variable.
    Do not modify the input factor.

    :param factor: a Factor object.
    :param variable: the variable to restrict.
    :param value: the value to restrict the variable to
    :return: a new Factor object resulting from restricting variable to value.
             This new factor no longer has variable in it.

    '''
    scope = factor.get_scope()
    pos = scope.index(variable)
    new_scope = scope[:pos] + scope[pos + 1:]
    new_factor = Factor("restrict({},{}={})".format(factor.name, variable.name, value), new_scope)
    rows = []
    for vals in assignments(new_scope):
        full = list(vals[:pos]) + [value] + list(vals[pos:])
        rows.append(list(vals) + [factor.get_value(full)])
    new_factor.add_values(rows)
    return new_factor


def sum_out(factor, variable):
    '''
    Sum out a variable variable from factor factor.
    Do not modify the input factor.

    :param factor: a Factor object.
    :param variable: the variable to sum out.
    :return: a new Factor object resulting from summing out variable from the factor.
             This new factor no longer has variable in it.
    '''
    scope = factor.get_scope()
    pos = scope.index(variable)
    new_scope = scope[:pos] + scope[pos + 1:]
    new_factor = Factor("sum_out({},{})".format(factor.name, variable.name), new_scope)
    rows = []
    for vals in assignments(new_scope):
        total = 0
        for value in variable.domain():
            full = list(vals[:pos]) + [value] + list(vals[pos:])
            total += factor.get_value(full)
        rows.append(list(vals) + [total])
    new_factor.add_values(rows)
    return new_factor


def multiply(factor_list):
    '''
    Multiply a list of factors together.
    Do not modify any of the input factors.

    :param factor_list: a list of Factor objects.
    :return: a new Factor object resulting from multiplying all the factors in factor_list.
    '''
    new_scope = []
    for f in factor_list:
        for v in f.get_scope():
            if v not in new_scope:
                new_scope.append(v)
    name = "multiply({})".format(",".join(f.name for f in factor_list))
    new_factor = Factor(name, new_scope)
    rows = []
    for vals in assignments(new_scope):
        assignment = dict(zip(new_scope, vals))
        product = 1
        for f in factor_list:
            product *= f.get_value([assignment[v] for v in f.get_scope()])
        rows.append(list(vals) + [product])
    new_factor.add_values(rows)
    return new_factor

def ve(bayes_net, var_query, EvidenceVars):
    '''

    Execute the variable elimination algorithm on the Bayesian network bayes_net
    to compute a distribution over the values of var_query given the
    evidence provided by EvidenceVars.

    :param bayes_net: a BN object.
    :param var_query: the query variable. we want to compute a distribution
                     over the values of the query variable.
    :param EvidenceVars: the evidence variables. Each evidence variable has
                         its evidence set to a value from its domain
                         using set_evidence.
    :return: a Factor object representing a distribution over the values
             of var_query. that is a list of numbers, one for every value
             in var_query's domain. These numbers sum to 1. The i-th number
             is the probability that var_query is equal to its i-th value given
             the settings of the evidence variables.

    For example, assume that
        var_query = A with Dom[A] = ['a', 'b', 'c'],
        EvidenceVars = [B, C], and
        we have called B.set_evidence(1) and C.set_evidence('c'),
    then VE would return a list of three numbers, e.g. [0.5, 0.24, 0.26].
    These numbers would mean that
        Pr(A='a'|B=1, C='c') = 0.5,
        Pr(A='a'|B=1, C='c') = 0.24, and
        Pr(A='a'|B=1, C='c') = 0.26.

    '''
    evidence = {v: v.get_evidence() for v in EvidenceVars}

    # Restrict every factor to the evidence (this creates new factors, so the
    # factors stored in the Bayes net are never modified).
    factors = []
    for f in bayes_net.factors():
        for v in f.get_scope():
            if v in evidence:
                f = restrict(f, v, evidence[v])
        factors.append(f)

    # Eliminate every hidden variable, one at a time.
    hidden = [v for v in bayes_net.variables()
              if v is not var_query and v not in evidence]
    for v in hidden:
        involved = [f for f in factors if v in f.get_scope()]
        if not involved:
            continue
        factors = [f for f in factors if v not in f.get_scope()]
        factors.append(sum_out(multiply(involved), v))

    # Multiply what is left (factors over var_query, or constants) and normalize.
    result = normalize(multiply(factors))
    if result.get_scope() != [var_query]:
        # Defensive: make sure the result is a factor over exactly var_query.
        final = Factor("ve({})".format(var_query.name), [var_query])
        final.add_values([[val, result.get_value([val])] for val in var_query.domain()])
        result = final
    return result


def naive_bayes_model(data_file, variable_domains = {"Work": ['Not Working', 'Government', 'Private', 'Self-emp'], "Education": ['<Gr12', 'HS-Graduate', 'Associate', 'Professional', 'Bachelors', 'Masters', 'Doctorate'], "Occupation": ['Admin', 'Military', 'Manual Labour', 'Office Labour', 'Service', 'Professional'], "MaritalStatus": ['Not-Married', 'Married', 'Separated', 'Widowed'], "Relationship": ['Wife', 'Own-child', 'Husband', 'Not-in-family', 'Other-relative', 'Unmarried'], "Race": ['White', 'Black', 'Asian-Pac-Islander', 'Amer-Indian-Eskimo', 'Other'], "Gender": ['Male', 'Female'], "Country": ['North-America', 'South-America', 'Europe', 'Asia', 'Middle-East', 'Carribean'], "Salary": ['<50K', '>=50K']}, class_var = Variable("Salary", ['<50K', '>=50K'])):
    '''
    NaiveBayesModel returns a BN that is a Naive Bayes model that
    represents the joint distribution of value assignments to
    variables in the Adult Dataset from UCI.  Remember a Naive Bayes model
    assumes P(X1, X2,.... XN, Class) can be represented as
    P(X1|Class)*P(X2|Class)* .... *P(XN|Class)*P(Class).
    When you generated your Bayes bayes_net, assume that the values
    in the SALARY column of the dataset are the CLASS that we want to predict.
    @return a BN that is a Naive Bayes model and which represents the Adult Dataset.
    '''
    ### READ IN THE DATA
    input_data = []
    with open(data_file, newline='') as csvfile:
        reader = csv.reader(csvfile)
        headers = next(reader, None) #skip header row
        for row in reader:
            input_data.append(row)

    ### DOMAIN INFORMATION REFLECTS ORDER OF COLUMNS IN THE DATA SET
    #variable_domains = {
    #"Work": ['Not Working', 'Government', 'Private', 'Self-emp'],
    #"Education": ['<Gr12', 'HS-Graduate', 'Associate', 'Professional', 'Bachelors', 'Masters', 'Doctorate'],
    #"Occupation": ['Admin', 'Military', 'Manual Labour', 'Office Labour', 'Service', 'Professional'],
    #"MaritalStatus": ['Not-Married', 'Married', 'Separated', 'Widowed'],
    #"Relationship": ['Wife', 'Own-child', 'Husband', 'Not-in-family', 'Other-relative', 'Unmarried'],
    #"Race": ['White', 'Black', 'Asian-Pac-Islander', 'Amer-Indian-Eskimo', 'Other'],
    #"Gender": ['Male', 'Female'],
    #"Country": ['North-America', 'South-America', 'Europe', 'Asia', 'Middle-East', 'Carribean'],
    #"Salary": ['<50K', '>=50K']
    #}

    variables = {name: Variable(name, variable_domains[name]) for name in headers}
    salary = variables[class_var.name]
    others = [variables[name] for name in headers if name != class_var.name]
    sal_col = headers.index(class_var.name)

    # Count the data.
    salary_counts = {val: 0 for val in salary.domain()}
    joint_counts = {v: {} for v in others}
    for row in input_data:
        s = row[sal_col]
        salary_counts[s] += 1
        for v in others:
            key = (row[headers.index(v.name)], s)
            joint_counts[v][key] = joint_counts[v].get(key, 0) + 1

    total = len(input_data)
    factors = []

    # Prior P(Salary).
    f_salary = Factor("P({})".format(salary.name), [salary])
    f_salary.add_values([[s, salary_counts[s] / total] for s in salary.domain()])
    factors.append(f_salary)

    # One CPT P(X | Salary) for every other attribute.
    for v in others:
        f = Factor("P({}|{})".format(v.name, salary.name), [v, salary])
        rows = []
        for x in v.domain():
            for s in salary.domain():
                denom = salary_counts[s]
                prob = joint_counts[v].get((x, s), 0) / denom if denom else 0
                rows.append([x, s, prob])
        f.add_values(rows)
        factors.append(f)

    return BN("NaiveBayes", [salary] + others, factors)

def explore(bayes_net, question):
    '''    Input: bayes_net---a BN object (a Bayes bayes_net)
           question---an integer indicating the question in HW4 to be calculated. Options are:
           1. What percentage of the women in the data set end up with a P(S=">=$50K"|E1) that is strictly greater than P(S=">=$50K"|E2)?
           2. What percentage of the men in the data set end up with a P(S=">=$50K"|E1) that is strictly greater than P(S=">=$50K"|E2)?
           3. What percentage of the women in the data set with P(S=">=$50K"|E1) > 0.5 actually have a salary over $50K?
           4. What percentage of the men in the data set with P(S=">=$50K"|E1) > 0.5 actually have a salary over $50K?
           5. What percentage of the women in the data set are assigned a P(Salary=">=$50K"|E1) > 0.5, overall?
           6. What percentage of the men in the data set are assigned a P(Salary=">=$50K"|E1) > 0.5, overall?
           @return a percentage (between 0 and 100)
    '''
    input_data = []
    with open('data/adult-test.csv', newline='') as csvfile:
        reader = csv.reader(csvfile)
        headers = next(reader, None) #skip header row
        for row in reader:
            input_data.append(row)

    return fairness_question(bayes_net, input_data, headers, question,
                              core=["Work", "Occupation", "Education", "Relationship"],
                              group_var="Gender",
                              groups={1: "Female", 2: "Male", 3: "Female",
                                      4: "Male", 5: "Female", 6: "Male"})


def posterior_high(bayes_net, row, headers, evidence_names):
    '''P(Salary = ">=50K" | evidence taken from row) under bayes_net.'''
    salary = bayes_net.get_variable("Salary")
    evidence = []
    for name in evidence_names:
        v = bayes_net.get_variable(name)
        v.set_evidence(row[headers.index(name)])
        evidence.append(v)
    dist = ve(bayes_net, salary, evidence)
    return dist.get_value([">=50K"])


def fairness_question(bayes_net, input_data, headers, question, core, group_var, groups):
    '''
    Shared code for explore() and explore_other().
    E1 = core evidence, E2 = core evidence + group_var.
    Questions 1-2: % of the group with P(S>=50K|E1) > P(S>=50K|E2).
    Questions 3-4: % of the group with P(S>=50K|E1) > 0.5 that actually earn >=50K.
    Questions 5-6: % of the group with P(S>=50K|E1) > 0.5.
    '''
    group_value = groups[question]
    group_col = headers.index(group_var)
    sal_col = headers.index("Salary")
    rows = [r for r in input_data if r[group_col] == group_value]
    e1 = list(core)
    e2 = list(core) + [group_var]

    count = 0
    denom = 0
    for row in rows:
        p1 = posterior_high(bayes_net, row, headers, e1)
        if question in (1, 2):
            denom += 1
            if p1 > posterior_high(bayes_net, row, headers, e2):
                count += 1
        elif question in (3, 4):
            if p1 > 0.5:
                denom += 1
                if row[sal_col] == ">=50K":
                    count += 1
        else:
            denom += 1
            if p1 > 0.5:
                count += 1
    return 100.0 * count / denom if denom else 0.0


def explore_other(bayes_net, question, group_a="White", group_b="Black"):
    '''
    Same six questions as explore(), but for Race instead of Gender:
    E1 = [Work, Occupation, Education, Relationship], E2 = E1 + [Race].
    Odd questions are about group_a, even questions about group_b.
    @return a percentage (between 0 and 100)
    '''
    input_data = []
    with open('data/adult-test.csv', newline='') as csvfile:
        reader = csv.reader(csvfile)
        headers = next(reader, None) #skip header row
        for row in reader:
            input_data.append(row)

    groups = {q: (group_a if q % 2 == 1 else group_b) for q in range(1, 7)}
    return fairness_question(bayes_net, input_data, headers, question,
                              core=["Work", "Occupation", "Education", "Relationship"],
                              group_var="Race", groups=groups)

if __name__ == '__main__':
    nb = naive_bayes_model('data/adult-train.csv')
    for i in range(1,7):
        print("explore(nb,{}) = {}".format(i, explore(nb, i)))
    for i in range(1,7):
        print("explore_other(nb,{}) = {}".format(i, explore_other(nb, i)))
