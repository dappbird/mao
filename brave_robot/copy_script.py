# coding=utf-8
import xml.etree.ElementTree as ET
import os
import shutil

serverPath = "../brave_server/"
clientPath = "../brave_client/assets/Script/"

curPath = os.getcwd() + "/"

#删除目录
def del_dir(dir):
    if dir.find(curPath) < 0:
        dir = curPath + dir
    if not os.path.exists(dir):
        return
    for root, dirs, files in os.walk(dir):
        for filename in files:
            os.remove(os.path.join(root, filename))
        for dir in dirs:
            dirname = os.path.join(root, dir)
            del_dir(dirname)

#拷贝目录
def copy_dir(dir, server):
    copy_dir_root = ""
    if server:
        copy_dir_root = serverPath
    else:
        copy_dir_root = clientPath

    sidx = dir.find(copy_dir_root)
    if sidx >= 0:
        dir = dir[sidx + len(copy_dir_root):]

    #创建文件夹
    dir_list = dir.split("/")
    if server:
        cur_dir = curPath
    else:
        cur_dir = curPath + "app/"
    for d in dir_list:
        cur_dir = cur_dir + "/" + d
        if not os.path.exists(cur_dir):
            os.mkdir(cur_dir)

    #拷贝文件
    for root, dirs, files in os.walk(copy_dir_root + dir):
        for filename in files:
            if filename.find(".meta") >= 0:
                continue
            src = os.path.join(root, filename)
            dst = src
            sidx = dst.find(copy_dir_root)
            if sidx >= 0:
                dst = dst[sidx + len(copy_dir_root):]
            if server:
                dst = curPath + dst
            else:
                dst = curPath + "app/" + dst
            if not os.path.exists(dst): 
                os.remove(dst)
            shutil.copyfile(src, dst)
        for dir in dirs:
            dirname = os.path.join(root, dir)
            sidx = dirname.find(copy_dir_root)
            dirname = dirname[sidx + len(copy_dir_root):]
            copy_dir(dirname, server)


#处理文件夹
def process(dir, server):
    # if server:
    #     del_dir(dir)
    # else:
    #     del_dir("app/" + dir)
    copy_dir(dir, server)


#具体目录
process("app/api", True)
process("app/data/defs", True)
process("data/struct", False)