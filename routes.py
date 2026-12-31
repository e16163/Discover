"""Replay the Discover route example with Python 3. No dependencies.
Illustrative city centers. Great-circle distances rounded to the nearest km.
Insertion: https://doi.org/10.1137/0206041
2-opt: https://doi.org/10.1287/opre.6.6.791
Exact check: https://doi.org/10.1137/0110015
"""
from functools import lru_cache
import json
import math
cities = {
    "Seattle":(47.61,-122.33),"San Francisco":(37.77,-122.42),
    "Los Angeles":(34.05,-118.24),"Phoenix":(33.45,-112.07),
    "Denver":(39.74,-104.99),"Dallas":(32.78,-96.80),
    "Chicago":(41.88,-87.63),"Atlanta":(33.75,-84.39),
    "Miami":(25.76,-80.19),"New York":(40.71,-74.01),
    "Boston":(42.36,-71.06),"Minneapolis":(44.98,-93.27),
    "Salt Lake City":(40.76,-111.89),"Nashville":(36.16,-86.78)
}
def distance(a,b):
    x,y,u,v=map(math.radians,a+b)
    return round(6371*math.acos(math.sin(x)*math.sin(u)+math.cos(x)*math.cos(u)*math.cos(y-v)))

d = [[distance(a,b) if a != b else 0 for b in cities.values()] for a in cities.values()]
nodes = set(range(len(cities)))

def length(path):
    return sum(d[a][b] for a,b in zip(path,path[1:]+path[:1]))

def build(method):
    path = [0]
    while len(path)<len(cities):
        left = nodes.difference(path)
        if method == 'Nearest neighbor':
            path.append(min(left, key=lambda j:(d[path[-1]][j],j)))
            continue
        if method == 'Farthest insertion':
            left = [max(left, key=lambda j:(min(d[k][j] for k in path),-j))]
        _, city, pos = min((d[a][j]+d[j][b]-d[a][b],j,i+1)
                           for j in left for i,(a,b) in enumerate(zip(path,path[1:]+path[:1])))
        path.insert(pos,city)
    return path

def two_opt(path):
    while True:
        best = min((path[:i]+path[i:j][::-1]+path[j:]
                    for i in range(1,len(path)) for j in range(i+2,len(path)+1)),key=length)
        if length(best)>=length(path):
            return path
        path = best

@lru_cache(None)
def shortest(start, remaining):
    if not remaining:
        return d[start][0]
    return min(d[start][j]+shortest(j,remaining-{j}) for j in remaining)

if __name__ == '__main__':
    paths = {m:build(m) for m in ['Nearest neighbor','Cheapest insertion','Farthest insertion']}
    paths['2-opt'] = two_opt(paths['Nearest neighbor'])
    optimum = shortest(0, frozenset(nodes-{0}))

    print('Shortest possible round trip:',optimum,'km')
    for name,path in paths.items():
        assert len(path)==len(nodes) and set(path)==nodes and length(path)>=optimum
        print(name,length(path),[j+1 for j in path+[0]])
    with open('routes.json','w') as out:
        json.dump(dict(points=[[y,x] for x,y in cities.values()],
                       paths=list(paths.values()),km=list(map(length,paths.values()))),out)
