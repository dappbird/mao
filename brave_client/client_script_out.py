# coding=utf-8
import datetime
import time
import xml.dom.minidom
import xml.etree.ElementTree as ET
import os
import struct
import shutil
import importlib, sys

importlib.reload(sys)

print(sys.getdefaultencoding())
importlib.reload(sys)  # 就是这么坑爹,否则下面会报错


curPath = os.getcwd()

#服务端路径
clientPath = curPath + "/assets/Script/"

lineList = []

def listdir(path, suffix):
    for file in os.listdir(path):
        file_path = os.path.join(path, file)
        if os.path.isdir(file_path):
            listdir(file_path, suffix)
        else:
            name, suf = os.path.splitext(file_path)
            if suf == suffix:
                #开始读取文件
                f = open(file_path, 'r', encoding = 'utf-8')
                line = f.readline()            # 调用文件的 readline()方法  
                while line:
                    if len(line.strip()) > 0 and line.strip().find("//") != 0:
                        lineList.append(line)
                    line = f.readline()
                f.close()
                lineList.append("\n")

listdir(curPath + "/assets/Script/", ".ts")


#截取前后3k行
dataFile = open("AllScript.ts", 'w', encoding = 'utf-8')
lineListLen = len(lineList)
for i in range(0, 3050):
    dataFile.write(lineList[i])

dataFile.write("/*前后"+ str(lineListLen) + "*/\n")

for i in range(lineListLen - 3050, lineListLen):
    dataFile.write(lineList[i])
dataFile.close()