import { E_DBType } from "../defs/data_base/E_DBType";


/**
 * 数据信息
 */
export class DBInfo {
    
    /**类型 */
    dbType = E_DBType.EnumCount;
    /**主键 */
    mainKey: string | number = 0;
    /**次键 */
    subKey: string | number = 0;
    /**数据(玩家的时候需要通过这个恢复旧数据，不要置空) */
    dbJsonData: string = null;
    /**解析后的数据 */
    classData: any = null;


    /**存储时间 */
    updateTime = 0;
    /**需要存储 */
    needSave = true;


    /**已释放*/
    protected _destroyed = false;


    private constructor() {

    }


    /**
     * 初始化
     * @param type 
     * @param mainKey 
     * @param subKey 
     * @returns 
     */
    public init(
        type: E_DBType,
        mainKey: string | number,
        subKey: string | number = 0,
        data: string = null
    ): this {
        
        this.dbType = type;
        this.mainKey = mainKey;
        this.subKey = subKey;
        if (data) {
            this.dbJsonData = data;
        }
        this.updateTime = 0;
        this.needSave = true;
        return this;
    }


    /**
     * 释放
     */
    public destroy(): void {
        if (this._destroyed) {
            return;
        }
        this._destroyed = true;

        this.dbType = E_DBType.EnumCount;
        this.mainKey = 0;
        this.subKey = 0;
        this.dbJsonData = null;       //释放
        this.classData = null;
        this.updateTime = 0;
        this.needSave = true;

        if (DBInfo.POOL.indexOf(this) === -1) {
            DBInfo.POOL.push(this);
        }
    }


    /**
     * 克隆
     */
    public clone(): DBInfo {
        const nv = DBInfo.create().init(this.dbType, this.mainKey, this.subKey, this.dbJsonData);
        return nv;
    }


    /**缓存池*/
    private static POOL: DBInfo[] = [];

    /**创建入口*/
    public static create(): DBInfo {
        const c = this.POOL.pop() || new DBInfo();
        c._destroyed = false;
        return c;
    }
}