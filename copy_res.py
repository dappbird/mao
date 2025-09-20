# coding=utf-8
import xml.etree.ElementTree as ET
import os
import shutil

curPath = os.getcwd()

def getIconFiles(dir, filenames, suffix):  # 查找根目录，文件后缀
    res = []
    for root, directory, files in os.walk(dir):  # =>当前根,根下目录,目录下的文件
        for filename in files:
            name, suf = os.path.splitext(filename)  # =>文件名,文件后缀
            # print(name, suf)
            if suf == suffix:
                filenames.append(filename)
                res.append(os.path.join(root, filename))  # =>吧一串字符串组合成路径
    return res


def delIconFiles(dir, suffix):
     for root, directory, files in os.walk(dir):  # =>当前根,根下目录,目录下的文件
        for filename in files:
            name, suf = os.path.splitext(filename)
            if suf == suffix:
                os.remove(os.path.join(root, filename))

#拷贝图片
def copy_icon(toPath, fromPath, suffix):
    iconClientPath = curPath + "/brave_client/assets/resources/com_res/" + toPath
    if os.path.exists(iconClientPath):
        delIconFiles(iconClientPath, suffix)
    else:
        os.mkdir(iconClientPath)
    iconClientPath = iconClientPath + "/"

    iconNames = []
    iconPaths = getIconFiles("art/UI/"+ fromPath + "/", iconNames, suffix)
    for i in range(0, len(iconPaths)):
        shutil.copyfile(iconPaths[i], iconClientPath + iconNames[i])


copy_icon("icons", "../wupin", ".png")  #消耗品ICON
copy_icon("equip_icon", "装备图标", ".png")  #装备ICON
copy_icon("random_event", "技能图标", ".png")  #随机事件
copy_icon("battle_buff", "buff", ".png")  #buff图标
copy_icon("attributes", "属性", ".png")  #属性图标
copy_icon("pray", "祝福图标", ".png")  #祝福图标
copy_icon("pet_head", "../head", ".png")  #宠物图标
copy_icon("talent_icon", "skill", ".png")  #天赋图标



def getSpineFiles(dir):  # 查找根目录，文件后缀
    res = []
    for root, directory, files in os.walk(dir):
        for filename in files:
            name, suf = os.path.splitext(filename)
            filenames.append(filename)
            res.append(os.path.join(root, filename))
    return res


def delSpineFiles(dir):
     for root, directory, files in os.walk(dir):
        for filename in files:
            name, suf = os.path.splitext(filename)
            if suf != ".meta":
                os.remove(os.path.join(root, filename))

#拷贝spine
def copy_spine(toPath, fromPath):
    spineClientPath = curPath + "/brave_client/assets/resources/spine/" + toPath
    if not os.path.exists(spineClientPath):
        os.mkdir(spineClientPath)

    fromPath = "art/spine/"+ fromPath

    for root, directory, files in os.walk(fromPath):
        for d in directory:
            toFinalPath = os.path.join(spineClientPath, d)
            if os.path.exists(toFinalPath):
                delSpineFiles(toFinalPath)
            else:
                os.mkdir(toFinalPath)
            fromFinalPath = os.path.join(root, d)
            for r2, d2, f2 in os.walk(fromFinalPath):
                for filename in f2:
                    shutil.copyfile(os.path.join(r2, filename), toFinalPath + "/" + filename)

#
copy_spine("", "spine_ui")
copy_spine("", "boss")
copy_spine("", "pet")

