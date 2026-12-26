# 3D modeller

Bu klasöre şu adlarla `.glb` koyunca oyun basit şekillerin yerine onları kullanır:
`wall` `arch` `door` `key` `jar` `guard` `minaret`.

- Ön yüz **+Z**, yukarı **+Y**. Boyut önemli değil, oyun kendisi ölçekler ve yere oturtur.
- `wall` bir kareyi (1×1) tam doldurmalı.
- Modeller yalnızca web adresinden (http) açılınca yüklenir; `index.html`'e çift tıklanınca basit şekiller görünür.
- Draco/Meshopt sıkıştırması kullanma.

## Mixamo animasyonlu kız (isteğe bağlı)

| Dosya | İçerik |
|---|---|
| `models/student_rig.glb` | İskeletli karakter (Mixamo'dan). Animasyonlar içine gömülebilir. |
| `models/anim/idle.glb` `walk.glb` `run.glb` `pour_milk.glb` | Gömülü değilse her biri tek animasyon |

- Gömülü animasyon adları tam olarak `idle`, `walk`, `run`, `pour_milk` olmalı. En az `idle` gerekir.
- Mixamo'da yürüme ve koşu için **In Place** işaretli olsun.
- Mixamo `.fbx` verir: Blender'da içe aktarıp **glTF 2.0 (.glb)** olarak dışa aktar.
- Tüm dosyalar aynı iskeleti kullanmalı. Dosya yoksa oyun kod ile harekete devam eder.
- Diğer parçalar: eğri minare `minaret.glb`, süt küpü `jar.glb`. `ExitGate` ve `WallTorch` henüz bağlı değil.
