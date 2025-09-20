import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDPetRank {
	/**进化等级*/
	id,
	/**消耗道具1--消耗道具id：pet.rankItem*/
	costINum1,
	/**消耗道具2消耗道具id：--pet.rankItem2*/
	costINum2,
	/**消耗道具3消耗道具id：global[13]*/
	costINum3,
	/**返回道具1消耗道具id：pet.rankItem*/
	backNum1,
	/**返回道具2消耗道具id：pet.rankItem2*/
	backNum2,
	/**返回道具3消耗道具id：global[13]*/
	backNum3,
	/**主技能等级*/
	mainSkillLv,
	/**名称*/
	name,
	/**添加角色系数*/
	lordcoef,

	/**枚举数量*/
	EnumCount
}



export class CDPetRank{
	/**进化等级*/
	public id: number;
	/**消耗道具1--消耗道具id：pet.rankItem*/
	public costINum1: number;
	/**消耗道具2消耗道具id：--pet.rankItem2*/
	public costINum2: number;
	/**消耗道具3消耗道具id：global[13]*/
	public costINum3: number;
	/**返回道具1消耗道具id：pet.rankItem*/
	public backNum1: number;
	/**返回道具2消耗道具id：pet.rankItem2*/
	public backNum2: number;
	/**返回道具3消耗道具id：global[13]*/
	public backNum3: number;
	/**主技能等级*/
	public mainSkillLv: number;
	/**名称*/
	public name: number;
	/**添加角色系数*/
	public lordcoef: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDPetRank.id: return this.id;
			case E_CDPetRank.costINum1: return this.costINum1;
			case E_CDPetRank.costINum2: return this.costINum2;
			case E_CDPetRank.costINum3: return this.costINum3;
			case E_CDPetRank.backNum1: return this.backNum1;
			case E_CDPetRank.backNum2: return this.backNum2;
			case E_CDPetRank.backNum3: return this.backNum3;
			case E_CDPetRank.mainSkillLv: return this.mainSkillLv;
			case E_CDPetRank.name: return this.name;
			case E_CDPetRank.lordcoef: return this.lordcoef;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDPetRank.id: this.id = v; break;
			case E_CDPetRank.costINum1: this.costINum1 = v; break;
			case E_CDPetRank.costINum2: this.costINum2 = v; break;
			case E_CDPetRank.costINum3: this.costINum3 = v; break;
			case E_CDPetRank.backNum1: this.backNum1 = v; break;
			case E_CDPetRank.backNum2: this.backNum2 = v; break;
			case E_CDPetRank.backNum3: this.backNum3 = v; break;
			case E_CDPetRank.mainSkillLv: this.mainSkillLv = v; break;
			case E_CDPetRank.name: this.name = v; break;
			case E_CDPetRank.lordcoef: this.lordcoef = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDPetRank> = new HashMap<number, CDPetRank>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDPetRank[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDPetRank();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].costINum1 = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].costINum2 = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].costINum3 = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].backNum1 = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].backNum2 = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].backNum3 = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].mainSkillLv = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].name = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].lordcoef = byte.readInt32();
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDPetRank{
		return this.datas ? this.datas.get(id) : null;
	}
}
