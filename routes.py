"""Replay the Discover route example with Python 3. No dependencies.
Data: https://github.com/mastqe/tsplib/blob/master/burma14.tsp
GEO distances follow TSPLIB95. Start at city 1 and break ties by city index.
Insertion: https://doi.org/10.1137/0206041
2-opt: https://doi.org/10.1287/opre.6.6.791
Exact check: https://doi.org/10.1137/0110015
"""
from functools import lru_cache
from math import acos, cos
import json

cities = [(16.47,96.10),(16.47,94.44),(20.09,92.54),(22.39,93.37),
          (25.23,97.24),(22.00,96.05),(20.47,97.02),(17.20,96.29),
          (16.30,97.38),(14.05,98.12),(16.53,97.38),(21.52,95.59),
          (19.41,97.13),(20.09,94.55)]

def degrees(x):
    return int(x) + (x-int(x))*5/3

def distance(a, b):
    lat, lon, other, east = [degrees(x)*3.141592/180 for x in a+b]
    q = cos(lon-east)
    return int(6378.388*acos(((1+q)*cos(lat-other)-(1-q)*cos(lat+other))/2)+1)

d = [[distance(a,b) if a != b else 0 for b in cities] for a in cities]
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
    assert optimum == 3323
    print('Shortest possible round trip:',optimum,'km')
    for name,path in paths.items():
        assert len(path)==len(nodes) and set(path)==nodes and length(path)>=optimum
        print(name,length(path),[j+1 for j in path+[0]])
    with open('routes.json','w') as out:
        json.dump(dict(points=[[degrees(y),degrees(x)] for x,y in cities],
                       paths=list(paths.values()),km=list(map(length,paths.values()))),out)
