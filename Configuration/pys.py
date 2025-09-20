# coding=utf-8
import xlrd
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


#客户端路径
clientPath = sys.argv[1] if len(sys.argv) > 1 else ""
if clientPath is None or clientPath == "":
    clientPath = "../brave_client"
clientScriptPath = clientPath + "/assets/Script/data/excel/"
clientDataPath = clientPath + "/assets/resources/data/"


#服务端路径
serverPath = sys.argv[2] if len(sys.argv) > 2 else ""
if serverPath is None or serverPath == "":
    serverPath = "../brave_server"
serverScriptPath = serverPath + "/app/data/excel/"
serverDataPath = serverPath + "/config/"


# excel中 数据格式如下:
def open_excel(file):
    try:
        data = xlrd.open_workbook(file)  # xlrd 操作excel的外部库
        return data
    except Exception as e:
        print(str(e))

#递归获取文件路径
def getFiles(dir, suffix, suffix2):  # 查找根目录，文件后缀
    res = []
    for root, directory, files in os.walk(dir):  # =>当前根,根下目录,目录下的文件
        for filename in files:
            name, suf = os.path.splitext(filename)  # =>文件名,文件后缀
            # print(name, suf)
            if suf == suffix or suf == suffix2:
                res.append(os.path.join(root, filename))  # =>吧一串字符串组合成路径
    return res

#递归获取文件名
def listdir(path, list_name, suffix, suffix2, find_sub):
    for file in os.listdir(path):
        file_path = os.path.join(path, file)
        if os.path.isdir(file_path) and find_sub:
            listdir(file_path, list_name, suffix, suffix2, find_sub)
        else:
            name, suf = os.path.splitext(file_path)
            if suf == suffix or suf == suffix2:
                list_name.append(file_path)

#递归删除指定后缀的文件
def delFiles(dir, suffix):
     for root, directory, files in os.walk(dir):  # =>当前根,根下目录,目录下的文件
        for filename in files:
            name, suf = os.path.splitext(filename)
            if suf == suffix:
                os.remove(os.path.join(root, filename))

#检测是否含有中文
def check_contain_chinese(check_str):
    for ch in check_str:
        if u'\u4e00' <= ch <= u'\u9fff':
            return True
    return False

printPass = False

#写入数据
def writeData(dataFile, vtype, v):
    if vtype == "int8" or vtype == "byte":
        dataFile.write(struct.pack('>b', int(v)))
    elif vtype == "uint8" or vtype == "ubyte":
        dataFile.write(struct.pack('>B', int(v)))
    elif vtype == "int16" or vtype == "short":
        dataFile.write(struct.pack('>h', int(v)))
    elif vtype == "uint16" or vtype == "ushort":
        dataFile.write(struct.pack('>H', int(v)))
    elif vtype == "int32" or vtype == "int":
        dataFile.write(struct.pack('>i', int(v)))
    elif vtype == "uint32" or vtype == "uint":
        dataFile.write(struct.pack('>I', int(v)))
    elif vtype == "int64" or vtype == "long":
        dataFile.write(struct.pack('>q', long(v)))
    else:
        if vtype != "string":
            print("不知道的数据类型：" + vtype)
        strv = str(v).encode("utf-8")
        dataFile.write(struct.pack('>H', len(strv)))
        for i in range(0, len(strv)):
            dataFile.write(struct.pack('>B', strv[i]))

flagRows = 4
scriptNameList = []

#服务端载入入口函数
def getLoadMainFuncServer():
    loadMainFunc = "import { Application } from 'pinus';\n"
    loadMainFunc = loadMainFunc + "import { readFileSync } from 'fs'\n"
    loadMainFunc = loadMainFunc + "import { Byte } from '../../api/io/Byte';\n\n"

    for i in range(0, len(scriptNameList)):
        loadMainFunc = loadMainFunc + "import { " + scriptNameList[i] + " } from './" + scriptNameList[i] + "';\n"
    
    loadMainFunc = loadMainFunc + "\n\n/**excel数据读取入口*/\n"
    loadMainFunc = loadMainFunc + "export class ExcelData {\n"

    loadMainFunc = loadMainFunc + "\n\t/**读取excel数据*/\n"
    loadMainFunc = loadMainFunc + "\tpublic static loadData(app: Application): void {\n"

    loadMainFunc = loadMainFunc + "\t\tconst data = readFileSync(app.getBase() + '/config/excel.bin');\n"
    loadMainFunc = loadMainFunc + "\t\tconst byte = new Byte(data);\n"

    for i in range(0, len(scriptNameList)):
        loadMainFunc = loadMainFunc + "\t\t" + scriptNameList[i] + ".load(byte);\n"
    
    loadMainFunc = loadMainFunc + "\t}\n"
    loadMainFunc = loadMainFunc + "}\n"

    return loadMainFunc

#客户端载入入口函数
def getLoadMainFuncClient():
    loadMainFunc = "import { ApiUtils } from '../../api/utils/ApiUtils';\n"
    loadMainFunc = loadMainFunc + "import { Byte } from '../../api/io/Byte';\n"
    loadMainFunc = loadMainFunc + "import { Loader } from '../../api/io/Loader';\n"
    loadMainFunc = loadMainFunc + "import { ITimer } from '../../api/timer/ITimer';\n"
    for i in range(0, len(scriptNameList)):
        loadMainFunc = loadMainFunc + "import { " + scriptNameList[i] + " } from './" + scriptNameList[i] + "';\n"

    loadMainFunc = loadMainFunc + "\n\n/**excel数据读取入口*/\n"
    loadMainFunc = loadMainFunc + "export class ExcelData {\n"

    loadMainFunc = loadMainFunc + "\n\t/**已加载数*/\n"
    loadMainFunc = loadMainFunc + "\tpublic static loadedCount = -1;\n"
    loadMainFunc = loadMainFunc + "\t/**需载数*/\n"
    loadMainFunc = loadMainFunc + "\tpublic static loadMaxCount = " + str(len(scriptNameList)) + ";\n"
    loadMainFunc = loadMainFunc + "\t/**加载中*/\n"
    loadMainFunc = loadMainFunc + "\tpublic static inLoading = false;\n"
    loadMainFunc = loadMainFunc + "\t/**回调列表*/\n"
    loadMainFunc = loadMainFunc + "\tpublic static callBackList: Function[] = [];\n"

    loadMainFunc = loadMainFunc + "\n\t/**读取excel数据*/\n"
    loadMainFunc = loadMainFunc + "\tpublic static loadData(callback?: Function): void {\n"

    loadMainFunc = loadMainFunc + "\t\tif (this.inLoading) {\n"
    loadMainFunc = loadMainFunc + "\t\t\tif (callback) {\n"
    loadMainFunc = loadMainFunc + "\t\t\t\tthis.callBackList.push(callback);\n"
    loadMainFunc = loadMainFunc + "\t\t\t}\n"
    loadMainFunc = loadMainFunc + "\t\t\treturn;\n"
    loadMainFunc = loadMainFunc + "\t\t}\n"

    loadMainFunc = loadMainFunc + "\t\tif (this.loadedCount >= this.loadMaxCount) {\n"
    loadMainFunc = loadMainFunc + "\t\t\tif (callback) {\n"
    loadMainFunc = loadMainFunc + "\t\t\t\tcallback();\n"
    loadMainFunc = loadMainFunc + "\t\t\t}\n"
    loadMainFunc = loadMainFunc + "\t\t\treturn;\n"
    loadMainFunc = loadMainFunc + "\t\t}\n"
    
    loadMainFunc = loadMainFunc + "\n\t\tthis.inLoading = true;\n"
    loadMainFunc = loadMainFunc + "\t\tif (callback) {\n"
    loadMainFunc = loadMainFunc + "\t\t\tthis.callBackList.push(callback);\n"
    loadMainFunc = loadMainFunc + "\t\t}\n\n"
    

    loadMainFunc = loadMainFunc + "\t\tLoader.load(\"data/\" + ApiUtils.ConfigVersion, (data: any) => {\n"
    loadMainFunc = loadMainFunc + "\t\t\tconst byte = new Byte(data);\n"
    loadMainFunc = loadMainFunc + "\t\t\tthis.loadedCount = 0;\n"
    loadMainFunc = loadMainFunc + "\t\t\tITimer.frameLoop(1, this, () => {\n"
    loadMainFunc = loadMainFunc + "\t\t\t\tswitch(this.loadedCount)\n"
    loadMainFunc = loadMainFunc + "\t\t\t\t{\n"
    loadMainFunc = loadMainFunc + "\t\t\t\t\tdefault:\n"
    loadMainFunc = loadMainFunc + "\t\t\t\t\t\t{\n"

    loadMainFunc = loadMainFunc + "\t\t\t\t\t\t\tthis.inLoading = false;\n"
    loadMainFunc = loadMainFunc + "\t\t\t\t\t\t\tITimer.clearAll(this);\n"
    loadMainFunc = loadMainFunc + "\t\t\t\t\t\t\tfor (let i = 0; i < this.callBackList.length; i++) {\n"
    loadMainFunc = loadMainFunc + "\t\t\t\t\t\t\t\tthis.callBackList[i]();\n"
    loadMainFunc = loadMainFunc + "\t\t\t\t\t\t\t}\n"

    loadMainFunc = loadMainFunc + "\t\t\t\t\t\t}\n"
    loadMainFunc = loadMainFunc + "\t\t\t\t\t\tbreak;\n"

    for i in range(0, len(scriptNameList)):
        loadMainFunc = loadMainFunc + "\t\t\t\t\tcase " + str(i) + ":\n"
        loadMainFunc = loadMainFunc + "\t\t\t\t\t\t" + scriptNameList[i] + ".load(byte);\n"
        loadMainFunc = loadMainFunc + "\t\t\t\t\t\tbreak;\n"
    
    loadMainFunc = loadMainFunc + "\t\t\t\t}\n"
    loadMainFunc = loadMainFunc + "\t\t\t\tthis.loadedCount++;\n"
    loadMainFunc = loadMainFunc + "\t\t\t});\n"
    loadMainFunc = loadMainFunc + "\t\t});\n\t}\n}\n"

    return loadMainFunc


#每个类型的读取类型
def getReadType(vtype):
    if vtype == "int8" or vtype == "byte":
        return "Int8"
    elif vtype == "uint8" or vtype == "ubyte":
        return "Uint8"
    elif vtype == "int16" or vtype == "short":
        return "Int16"
    elif vtype == "uint16" or vtype == "ushort":
        return "Uint16"
    elif vtype == "int32" or vtype == "int":
        return "Int32"
    elif vtype == "uint32" or vtype == "uint":
        return "Uint32"
    elif vtype == "int64" or vtype == "long":
        return "Long"
    else:
        return "String"

#代码头
def getScriptHead(table, table_name):
    className = "CD" + table_name
    scriptNameList.append(className)

    importSrc = "import { Byte } from '../../api/io/Byte';\n"
    importSrc = importSrc + "import { HashMap } from '../../api/struct/HashMap';\n"

    enumName = "E_" + className
    enumSrc = "\n\nexport const enum " + enumName + " {\n"

    getAttrSrc = "\n\n\t/**获取属性值*/\n"
    getAttrSrc = getAttrSrc + "\tpublic getAttr(idx: number): any {\n"
    getAttrSrc = getAttrSrc + "\t\tswitch(idx) { \n"
    getAttrSrc = getAttrSrc + "\t\t\tdefault: return;"

    setAttrSrc = "\n\n\t/**设置属性值*/\n"
    setAttrSrc = setAttrSrc + "\tpublic setAttr(idx: number, v: any): void {\n"
    setAttrSrc = setAttrSrc + "\t\tswitch(idx) { \n"
    setAttrSrc = setAttrSrc + "\t\t\tdefault: break;"

    classSrc = "\n\nexport class " + className + "{\n"

    loadFunSrc = "\n\n\t/**加载数据*/\n"
    loadFunSrc = loadFunSrc + "\tpublic static load(byte: Byte): void{\n"
    loadFunSrc = loadFunSrc + "\t\tconst size = byte.readInt32();\n"
    loadFunSrc = loadFunSrc + "\t\tconst list : " + className + "[] = [];\n"
    loadFunSrc = loadFunSrc + "\t\tlet i :number;\n\n"
    loadFunSrc = loadFunSrc + "\t\tfor (i = 0; i < size; i++) {\n"
    loadFunSrc = loadFunSrc + "\t\t\tlist[i] = new " + className + "();\n"
    loadFunSrc = loadFunSrc + "\t\t}\n"

    loadAttributePrev = "\t\tfor (i = 0; i < size; i++) {\n"
    loadAttributePrev = loadAttributePrev + "\t\t\tlist[i]."
    loadAttributeEnd = "\t\t}\n"

    keyFlag = "number"
    ncols = table.ncols

    for ncol in range(0, ncols):
        canPass = 0
        for nrow in range(1, flagRows):  # 遍历表头
            v = table.cell_value(rowx=nrow, colx=ncol)
            if v is None:
                canPass = canPass + 1
                continue
            key = str(v).strip()
            if key == "" or key is None:
                canPass = canPass + 1
                continue
        if  canPass >= 3:
          #  print(table_name, "实际导出列数", ncol)
            break
        if  canPass > 0:
            continue

        vtip = str(table.cell_value(rowx=0, colx=ncol)).strip()
        vname = str(table.cell_value(rowx=1, colx=ncol)).strip()
        vtype = str(table.cell_value(rowx=2, colx=ncol)).strip().lower()

        isArray = False
        if vtype.find("[]") >= 0:
            isArray = True
            vtype = vtype.replace("[]", "")
        rangeIdx = vtype.find(":")
        if rangeIdx > 0:
            vtype = vtype[:rangeIdx]

        vtip = vtip.replace("\n", "--")
        classSrc = classSrc + "\t/**" + vtip + "*/\n"
        classSrc = classSrc + "\tpublic " + vname + ": "

        if vtype == "string":
            classSrc = classSrc + "string"
        elif vtype == "int64" or vtype == "long":
            classSrc = classSrc + "Long"
        else:
            classSrc = classSrc + "number"

        if isArray:
            classSrc = classSrc + "[]"
        classSrc = classSrc + ";\n"

        #枚举和存取
        enumSrc = enumSrc + "\t/**" + vtip + "*/\n"
        enumSrc = enumSrc + "\t" + vname + ",\n"

        getAttrSrc = getAttrSrc + "\n\t\t\tcase " + enumName + "." + vname + ": return this." + vname + ";"
        setAttrSrc = setAttrSrc + "\n\t\t\tcase " + enumName + "." + vname + ": this." + vname + " = v; break;"

        #写类型数据
        if ncol == 0:
            if vtype == "string":
                keyFlag = "string"
            elif vtype == "int64" or vtype == "long":
                keyFlag = "Long"
            dataTypeSrc = "\n\t/**数据*/\n"
            dataTypeSrc = dataTypeSrc + "\tpublic static datas: HashMap<" + keyFlag + ", CD" + table_name + "> = "
            dataTypeSrc = dataTypeSrc + "new HashMap<" + keyFlag + ", CD" + table_name + ">();\n\n"
            loadFunSrc = dataTypeSrc + loadFunSrc

        if isArray:
            loadFunSrc = loadFunSrc + loadAttributePrev + vname + " = [];\n"
            loadFunSrc = loadFunSrc + "\t\t\tconst attrArray = list[i]." + vname + ";\n" 
            loadFunSrc = loadFunSrc + "\t\t\tconst arraySize = byte.readInt32();\n" 
            loadFunSrc = loadFunSrc + "\t\t\tfor (let j = 0; j < arraySize; j++) {\n"
            loadFunSrc = loadFunSrc + "\t\t\t\tattrArray[j] = byte.read" + getReadType(vtype) + "();\n"
            loadFunSrc = loadFunSrc + "\t\t\t}\n"
        else:
            loadFunSrc = loadFunSrc + loadAttributePrev + vname + " = byte.read" + getReadType(vtype) + "();\n"

        #写入主键
        if ncol == 0:
            loadFunSrc = loadFunSrc + "\t\t\tthis.datas.put(list[i]." + vname + ", list[i]);\n" 

        loadFunSrc = loadFunSrc + loadAttributeEnd
    loadFunSrc = loadFunSrc + "\t}\n"


    #枚举和取值
    enumSrc = enumSrc + "\n\t/**枚举数量*/\n\tEnumCount\n}\n\n"
    getAttrSrc = getAttrSrc + "\n\t\t}\n\t}\n\n"
    setAttrSrc = setAttrSrc + "\n\t\t}\n\t}\n\n"

    #获取函数
    getFunc = "\n\n\t/** 获取数据*/\n"
    getFunc = getFunc + "\tpublic static getData(id: " + keyFlag + "): " + className + "{\n"
    getFunc = getFunc + "\t\treturn this.datas ? this.datas.get(id) : null;\n"
    getFunc = getFunc + "\t}\n"

    return importSrc + enumSrc + classSrc + getAttrSrc + setAttrSrc + loadFunSrc + getFunc + "}\n"

#excel sheet读取
def excel_table_byindex(table, table_name, dataFile):
    nrows = table.nrows
    ncols = table.ncols
    if ncols == 0 or nrows == 0:
        return

    #忽略的
    firstCellValue = str(table.cell_value(rowx=0, colx=0))
    if firstCellValue == "" or firstCellValue.find("not-table") >= 0 or table_name.find("sheet") >= 0 or check_contain_chinese(table_name):
        return

    print(table_name, nrows - flagRows, ncols)

    rowFlag = "~~~"
    colFlag = "`~`"
    arrayFlag = "|"
    excelContent = ""

    writeData(dataFile, "int32", nrows - flagRows)
    
    #导出数据
    for ncol in range(0, ncols):  # 遍历每一列
        canPass = 0
        for nrow in range(1, flagRows):  # 遍历表头
            v = table.cell_value(rowx=nrow, colx=ncol)
            if v is None:
                canPass = canPass + 1
                continue
            key = str(v).strip()
            if key == "" or key is None:
                canPass = canPass + 1
                continue
        if  canPass >= 3:
            print(table_name, "实际导出列数", ncol)
            break
        if canPass > 0:
            continue

        vtype = str(table.cell_value(rowx=2, colx=ncol)).strip()
        vuse = str(table.cell_value(rowx=3, colx=ncol)).strip()

        isArray = False
        if vtype.find("[]") >= 0:
            isArray = True
            vtype = vtype.replace("[]", "")
        rangeIdx = vtype.find(":")
        if rangeIdx > 0:
            vtype = vtype[:rangeIdx]

        #写数据
        for nrow in range(flagRows, nrows):
            k = table.cell(rowx=nrow, colx=ncol)
            v = table.cell_value(rowx=nrow, colx=ncol)
            #0 empty,1 string, 2 number, 3 date, 4 boolean, 5 error
            if k is None:
                print(table_name + " cell error:" + (nrow + 1) + ", " + (ncol + 1))
                continue

            cellType = k.ctype

            if vtype == "string":
                if v is None:
                    v = ""
                elif cellType == 2:
                    v = str(int(v))
           
            if v is None:
                print(table_name + " cell value error:" + (nrow + 1) + ", " + (ncol + 1))
            elif isArray:
                if cellType == 2:
                    writeData(dataFile, "int", 1)
                    writeData(dataFile, vtype, v)
                else:
                    vs = str(v).split(arrayFlag)
                    vslen = len(vs)
                    if vslen == 1 and vs[0] == "":
                        vslen = 0
                    # if table_name.find("Skill") >= 0:
                    #     print(table_name + " array length = " + str(vslen) + ", " + str(v))
                    writeData(dataFile, "int", vslen)
                    for idx in range(vslen):
                        if vtype != "string" and vs[idx] == "":
                            vs[idx] = 0
                        writeData(dataFile, vtype, vs[idx])
            else:
                if str(v) == "":
                    v = 0
                writeData(dataFile, vtype, v)
                
    with open("CD" + table_name + ".ts", "w", encoding = 'utf-8') as tsFile:
        tsFile.write(getScriptHead(table, table_name))


#处理入口
curPath = os.getcwd()

filenames = []
listdir(curPath, filenames, ".xlsx", ".xlsm", find_sub=False)
excelDataName = "excel.bin"
dataFile = open(excelDataName, 'wb')

for file_name in filenames:
    data = open_excel(file_name)  # 打开excel
    if data:
        sheet_names = data.sheet_names()
        for table_name in sheet_names:
            table = data.sheet_by_name(table_name)
            nrows = table.nrows
            excel_table_byindex(table, table_name, dataFile)

#保存数据文件
dataFile.close()

#保存入口文件
dataFile = open("ExcelDataClient.ts", 'w', encoding = 'utf-8')
dataFile.write(getLoadMainFuncClient())
dataFile.close()

dataFile = open("ExcelDataServer.ts", 'w', encoding = 'utf-8')
dataFile.write(getLoadMainFuncServer())
dataFile.close()


#-客户端
if os.path.exists(clientScriptPath):
    delFiles(clientScriptPath, ".ts")
else:
    os.mkdir(clientScriptPath)
for i in range(0, len(scriptNameList)):
    shutil.copyfile(scriptNameList[i] + ".ts", clientScriptPath + scriptNameList[i] + ".ts")
shutil.copyfile("ExcelDataClient.ts", clientScriptPath + "ExcelData.ts")
shutil.copyfile(excelDataName, clientDataPath + excelDataName)

#-服务端
if os.path.exists(serverScriptPath):
    shutil.rmtree(serverScriptPath)
os.mkdir(serverScriptPath)
for i in range(0, len(scriptNameList)):
    shutil.copyfile(scriptNameList[i] + ".ts", serverScriptPath + scriptNameList[i] + ".ts")
shutil.copyfile("ExcelDataServer.ts", serverScriptPath + "ExcelData.ts")
shutil.copyfile(excelDataName, serverDataPath + excelDataName)


#-删除本地的
for i in range(0, len(scriptNameList)):
    os.remove(scriptNameList[i] + ".ts")
os.remove("ExcelDataServer.ts")
os.remove("ExcelDataClient.ts")
os.remove(excelDataName)