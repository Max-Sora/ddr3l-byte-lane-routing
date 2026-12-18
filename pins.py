"""Ball mapping for the low byte only. Full package geometry is supplied by KiCad."""
TI='Package_BGA:BGA-324_15.0x15.0mm_Layout18x18_P0.8mm_Ball0.5mm_Pad0.4mm_NSMD'
RAM='Package_BGA:FBGA-78_8x10.5mm_Layout9x13_P0.8mm'
signals=['DQ'+str(i) for i in range(8)]+['DM','DQS_P','DQS_N']
ball1='M3 M4 N1 N2 N3 N4 P3 P4 M2 P1 P2'.split()
ball2='B3 C7 C2 C8 E3 E8 D2 E7 B7 C3 D3'.split()
