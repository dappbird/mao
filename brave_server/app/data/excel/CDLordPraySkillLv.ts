import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDLordPraySkillLv {
	/**id，LordPraySkill*100+等级*/
	id,
	/**升级需求id*/
	reqUnlockid,
	/**升级消耗道具*/
	costItem,
	/**升级消耗数量*/
	costNum,

	/**枚举数量*/
	EnumCount
}



export class CDLordPraySkillLv{
	/**id，LordPraySkill*100+等级*/
	public id: number;
	/**升级需求id*/
	public reqUnlockid: number;
	/**升级消耗道具*/
	public costItem: number;
	/**升级消耗数量*/
	public costNum: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDLordPraySkillLv.id: return this.id;
			case E_CDLordPraySkillLv.reqUnlockid: return this.reqUnlockid;
			case E_CDLordPraySkillLv.costItem: return this.costItem;
			case E_CDLordPraySkillLv.costNum: return this.costNum;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDLordPraySkillLv.id: this.id = v; break;
			case E_CDLordPraySkillLv.reqUnlockid: this.reqUnlockid = v; break;
			case E_CDLordPraySkillLv.costItem: this.costItem = v; break;
			case E_CDLordPraySkillLv.costNum: this.costNum = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDLordPraySkillLv> = new HashMap<number, CDLordPraySkillLv>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDLordPraySkillLv[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDLordPraySkillLv();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].reqUnlockid = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].costItem = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].costNum = byte.readInt32();
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDLordPraySkillLv{
		return this.datas ? this.datas.get(id) : null;
	}
}
