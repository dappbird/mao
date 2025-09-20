import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDEquipmentRune {
	/**符文id*/
	id,
	/**被动技能*/
	skill,
	/**套装时相当于拥有该装备*/
	equipment,

	/**枚举数量*/
	EnumCount
}



export class CDEquipmentRune{
	/**符文id*/
	public id: number;
	/**被动技能*/
	public skill: number;
	/**套装时相当于拥有该装备*/
	public equipment: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDEquipmentRune.id: return this.id;
			case E_CDEquipmentRune.skill: return this.skill;
			case E_CDEquipmentRune.equipment: return this.equipment;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDEquipmentRune.id: this.id = v; break;
			case E_CDEquipmentRune.skill: this.skill = v; break;
			case E_CDEquipmentRune.equipment: this.equipment = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDEquipmentRune> = new HashMap<number, CDEquipmentRune>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDEquipmentRune[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDEquipmentRune();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].skill = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].equipment = byte.readInt32();
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDEquipmentRune{
		return this.datas ? this.datas.get(id) : null;
	}
}
