"""Arena Rift XR procedural scene generator. Run with Blender --background --python."""
import bpy
import math
import random
import json
import os
import sys
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
config = json.loads(args[0])
seed = int(config["seed"])
biome = config["arena"]
out = os.path.abspath(config["output"])
os.makedirs(out, exist_ok=True)
rng = random.Random(seed)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.context.preferences.filepaths.save_version = 0
materials = {}
def material(color):
    if color not in materials:
        m = bpy.data.materials.new("Rift " + color)
        rgb = [int(color[i:i+2],16)/255 for i in (0,2,4)]
        rgb = [v/12.92 if v < .04045 else ((v+.055)/1.055)**2.4 for v in rgb]
        m.diffuse_color = (*rgb,1)
        m.use_nodes = True
        p = m.node_tree.nodes.get("Principled BSDF")
        p.inputs["Base Color"].default_value = (*rgb,1)
        p.inputs["Roughness"].default_value = .82
        materials[color] = m
    return materials[color]
def finish(obj, name, color):
    obj.name = name
    obj.data.materials.clear()
    obj.data.materials.append(material(color))
    for p in obj.data.polygons:
        p.use_smooth = False
    return obj
def cone(name, pos, r1, r2, depth, color, vertices=6):
    bpy.ops.mesh.primitive_cone_add(vertices=vertices, radius1=r1, radius2=r2, depth=depth, location=pos)
    return finish(bpy.context.object, name, color)
def rock(pos, scale, color):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1, location=pos)
    obj = finish(bpy.context.object, "Weathered stone", color)
    obj.scale = scale
    obj.rotation_euler.z = rng.random()*6.28
    return obj
pal = {
 "forest": ("405c51","729462","9ab184","486f49","69a561","b5d58a"),
 "crater": ("493e61","756188","9980a9","6a4b94","ad8bdc","e2b9ff"),
 "coast": ("706963","be9d69","ddc28f","547f88","63b5b1","a4e5d2"),
 "village": ("544d46","779569","c0a67b","6e5947","b0774d","e6c790"),
 "woodland": ("3e574a","668458","91a36c","386047","599660","a4c77a"),
 "ruins": ("51465f","726184","a08eb2","634f78","987bbd","d9b2f4"),
 "ice": ("476574","79aec2","a5d4df","5192b5","87cce5","e0f7fa"),
 "stadium": ("62534e","987b68","bea080","756051","ac896c","dec4a1")
}[biome]
base, turf, path, dark, mid, light = pal
cone("Basalt foundation",(0,0,-.65),4.45,5.25,.85,base,12)
cone("Stratum",(0,0,-.24),5.23,5.32,.16,path,12)
cone("Terrain",(0,0,-.09),5.2,5.2,.20,turf,12)
cone("Combat clearing",(0,0,.02),3.85,3.85,.022,path,12)
for x,y in [(-1.9,-1.1),(1.9,1.2)]:
    cone("Combat dais",(x,y,.055),1.2,1.12,.045,turf,32)
    # thin rings made from a mesh annulus
    bpy.ops.mesh.primitive_torus_add(major_radius=1.03,minor_radius=.018,major_segments=48,minor_segments=4,location=(x,y,.085))
    finish(bpy.context.object,"Inlaid ring",light)
for i in range(75):
    a=rng.random()*math.tau
    rad=rng.uniform(4.05,4.95)
    x,y=math.cos(a)*rad,math.sin(a)*rad
    if y < -2.8:
        continue
    if biome in ("forest","woodland") and i%3==0:
        h=rng.uniform(.72,1.23)
        cone("Tree trunk",(x,y,.4*h),.15*h,.08*h,.8*h,"715746",5)
        for j in range(3):
            cone("Layered canopy",(x,y,(.94+j*.36)*h),(.67-j*.14)*h,0,(.95-j*.1)*h,[dark,mid,light][j],6)
    elif biome in ("crater","ruins","ice") and i%2==0:
        obj=cone("Crystal",(x,y,.42),.27,.05,rng.uniform(.55,1.4),mid,5)
        obj.rotation_euler.y=rng.uniform(-.3,.3)
    else:
        rock((x,y,.15),(rng.uniform(.16,.4),rng.uniform(.16,.4),rng.uniform(.15,.42)),dark)
        if biome=="forest":
            cone("Ground sprig",(x+.18,y,.18),.12,0,.36,light,4)
# Modular buildings and standing stones stay outside the central clearing.
def box(name, pos, scale, color):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos)
    obj=finish(bpy.context.object,name,color)
    obj.scale=scale
    return obj
if biome == "coast":
    # A fixed, faceted tidal pool along the rear rim.
    verts, faces = [], []
    for i in range(19):
        angle = math.pi * i / 18
        for radius in (4.08, 5.05):
            verts.append((radius*math.cos(angle), radius*math.sin(angle), .028))
        if i:
            n = i*2
            faces.append((n-2, n-1, n+1, n))
    data = bpy.data.meshes.new("Tidal surface")
    data.from_pydata(verts, [], faces)
    data.update()
    water = bpy.data.objects.new("Tidal surface", data)
    bpy.context.collection.objects.link(water)
    finish(water, "Tidal surface", "55a9b5")
    for i in range(15):
        angle = math.pi * (i+.5) / 15
        x, y = 4.13*math.cos(angle), 4.13*math.sin(angle)
        rock((x, y, .045), (.13, .045, .025), "b3e3d8")
if biome == "forest":
    for i in range(22):
        angle = rng.uniform(0, math.pi)
        radius = rng.uniform(4.0, 4.8)
        x, y = radius*math.cos(angle), radius*math.sin(angle)
        cone("Flower stem", (x, y, .18), .035, .025, .32, dark, 4)
        rock((x, y, .35), (.13, .13, .1), "e6ba75")
if biome=="village":
    for x,y in [(-3.6,2.1),(-1.8,4.0),(1.2,4.0),(3.7,2.0)]:
        box("House foundation",(x,y,.16),(1.1,.85,.25),base)
        box("House walls",(x,y,.65),(.95,.75,.85),light)
        roof=cone("Hipped roof",(x,y,1.22),.83,.28,.55,dark,4)
        roof.rotation_euler.z=math.pi/4
        box("Door",(x,y-.38,.52),(.23,.04,.5),base)
        box("Window",(x+.32,y-.39,.72),(.17,.04,.18),mid)
if biome in ("ruins","stadium"):
    for x,y in [(-3.7,2.2),(-1.8,4.0),(1.2,4.0),(3.7,2.0)]:
        cone("Plinth",(x,y,.17),.55,.5,.28,base,6)
        cone("Standing stone",(x,y,.84),.35,.28,1.22,mid,5)
        cone("Crown",(x,y,1.46),.4,.3,.19,light,5)
if biome=="stadium":
    for x,y in [(-3.4,2.5),(-1.8,4.0),(1.2,4.0),(3.6,2.4)]:
        for tier in range(3):
            box("Terraced seating",(x,y+tier*.15,.16+tier*.18),(1.15,.72-tier*.12,.2),[base,mid,light][tier])
# Small, low-contrast flecks provide scale without obstructing the field.
for i in range(90):
    a=rng.random()*math.tau
    r=math.sqrt(rng.random())*3.7
    x,y=math.cos(a)*r,math.sin(a)*r
    if min(math.hypot(x+1.9,y+1.1),math.hypot(x-1.9,y-1.2))<1.25:
        continue
    cone("Ground fleck",(x,y,.034),rng.uniform(.025,.075),.015,.012,turf,4)
# Export geometry only. The camera and lighting are added afterward for preview.
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=os.path.join(out,biome+".glb"),export_format="GLB",use_selection=True)
bpy.ops.object.select_all(action="DESELECT")
scene=bpy.context.scene
scene.render.engine="CYCLES"
scene.cycles.samples=12
scene.cycles.use_denoising=True
scene.render.resolution_x=640
scene.render.resolution_y=480
scene.render.resolution_percentage=100
scene.world.color=(.22,.28,.32)
bpy.ops.object.camera_add(location=(0,-13,9))
camera=bpy.context.object
camera.rotation_euler=(Vector((0,0,0))-camera.location).to_track_quat("-Z","Y").to_euler()
camera.data.type="ORTHO"
camera.data.ortho_scale=13
scene.camera=camera
bpy.ops.object.light_add(type="AREA",location=(-4,-5,9))
light_obj=bpy.context.object
light_obj.data.energy=1800
light_obj.data.shape="DISK"
light_obj.data.size=7
light_obj.rotation_euler=(Vector((0,0,0))-light_obj.location).to_track_quat("-Z","Y").to_euler()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,biome+".blend"))
scene.render.image_settings.file_format="PNG"
scene.render.filepath=os.path.join(out,biome+".png")
bpy.ops.render.render(write_still=True)


