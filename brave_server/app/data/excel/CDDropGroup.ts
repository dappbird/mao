import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDDropGroup {
	/**编号(主键)--同drop表格dropid*/
	id,
	/**掉落池--0单个掉落*/
	dropGroupid,
	/**活动id，额外掉落*/
	activityid,

	/**枚举数量*/
	EnumCount
}



export class CDDropGroup{
	/**编号(主键)--同drop表格dropid*/
	public id: number;
	/**掉落池--0单个掉落*/
	public dropGroupid: number;
	/**活动id，额外掉落*/
	public activityid: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDDropGroup.id: return this.id;
			case E_CDDropGroup.dropGroupid: return this.dropGroupid;
			case E_CDDropGroup.activityid: return this.activityid;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDDropGroup.id: this.id = v; break;
			case E_CDDropGroup.dropGroupid: this.dropGroupid = v; break;
			case E_CDDropGroup.activityid: this.activityid = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDDropGroup> = new HashMap<number, CDDropGroup>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDDropGroup[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDDropGroup();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].dropGroupid = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].activityid = byte.readInt32();
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDDropGroup{
		return this.datas ? this.datas.get(id) : null;
	}
}
